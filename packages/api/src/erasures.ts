/**
 * Erasure log (student release). When a learner deletes their account, the deletion must survive a restore: a backup taken before the
 * deletion still holds the learner. So each deletion is first appended to a small log kept OUTSIDE the database file, holding only a
 * hash of the account's random id and the time (no name, email or learning data). The log is applied:
 *
 *  - at every ordinary start-up, before the server listens, and
 *  - to the staged copy of each application-supported restore, after checking explicit current coverage.
 *
 * Entries are kept for MTP_ERASURE_LOG_DAYS (default 400): set it at least as long as the oldest backup you could restore, including any
 * provider backups. Guests deleted by the retention policy are not logged: after a restore they still meet the policy and are deleted again
 * by the next retention run.
 *
 * On by default whenever automatic backups are on (MTP_BACKUP_DIR); the file is MTP_ERASURE_LOG, or `erasures.log` next to the database.
 */
import { appendFileSync, closeSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, readSync, renameSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import type { DatabaseSync } from "node:sqlite";

export const DEFAULT_ERASURE_LOG_DAYS = 400;
const hashId = (id: string) => createHash("sha256").update(`mtp-erasure-v1:${id}`).digest("hex");

export interface ErasureLog {
  file: string;
  keepDays: number;
  /** Append (durably) before the account is deleted. Throws if the log cannot be written, so nothing is deleted unlogged. */
  record(userId: string, at?: Date): void;
  /** Delete every logged account still present in `db` (with all its records, by cascade). Returns how many. */
  apply(db: DatabaseSync): number;
  /** Drop entries older than `keepDays`. Returns how many were dropped. */
  prune(now?: Date): number;
}

export function erasureLogFromEnv(env: Record<string, string | undefined>, dbPath: string, backupsOn: boolean): ErasureLog | null {
  const raw = env.MTP_ERASURE_LOG_DAYS?.trim();
  if (raw && !/^[1-9]\d{0,4}$/.test(raw)) throw new Error(`MTP_ERASURE_LOG_DAYS must be a whole number of days, 1 or more (got "${raw}").`);
  const file = env.MTP_ERASURE_LOG?.trim() || (backupsOn ? join(dirname(dbPath), "erasures.log") : "");
  if (!file) return null;
  if (!file.startsWith("/")) throw new Error(`MTP_ERASURE_LOG must be an absolute path (got "${file}").`);
  return createErasureLog(file, raw ? Number(raw) : DEFAULT_ERASURE_LOG_DAYS);
}

/**
 * Authorise one restore using an independently retained ledger confirmed complete through the write stop.
 * This checks the operator's fresh attestation and the exact bytes, not the completeness of the source.
 * The operator must not attest an older volume's ledger or a newly invented empty ledger.
 */
export function recoveryCoverage(log: ErasureLog | null, approval: string | undefined, now = new Date()) {
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)\/([0-9a-f]{64})\/([0-9a-f]{64})$/.exec(approval ?? "");
  const covered = match ? new Date(match[1]!) : null;
  if (!match || !covered || !Number.isFinite(covered.getTime()) || covered.toISOString() !== match[1] ||
      covered > now || now.getTime() - covered.getTime() > 60 * 60_000) {
    throw new Error("Restore requires fresh MTP_RESTORE_COVERAGE=<UTC ISO timestamp>/<backup SHA-256>/<erasure ledger SHA-256> (see student release runbook).");
  }
  if (!log || !existsSync(log.file)) throw new Error("Restore needs the current independently retained erasure ledger; a missing ledger is not empty.");
  const body = readFileSync(log.file);
  if (createHash("sha256").update(body).digest("hex") !== match[3]) throw new Error("Restore erasure ledger does not match MTP_RESTORE_COVERAGE.");
  const lines = body.toString("utf8").split("\n");
  if (lines.at(-1) === "") lines.pop();
  const hashes = new Set<string>();
  for (const line of lines) {
    const row = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)\t([0-9a-f]{64})$/.exec(line);
    const at = row ? new Date(row[1]!) : null;
    if (!row || !at || !Number.isFinite(at.getTime()) || at.toISOString() !== row[1] || at > covered) {
      throw new Error("Restore erasure ledger is malformed or contains an entry after its coverage date.");
    }
    hashes.add(row[2]!);
  }
  const expectedBackup = match[2];
  return {
    verifyBackup(file: string) {
      const hash = createHash("sha256");
      const fd = openSync(file, "r");
      try {
        const chunk = Buffer.alloc(64 * 1024);
        for (let n = readSync(fd, chunk, 0, chunk.length, null); n; n = readSync(fd, chunk, 0, chunk.length, null)) {
          hash.update(chunk.subarray(0, n));
        }
      } finally {
        closeSync(fd);
      }
      if (hash.digest("hex") !== expectedBackup) throw new Error("Restore backup does not match MTP_RESTORE_COVERAGE.");
    },
    apply: (db: DatabaseSync) => applyHashes(db, hashes),
  };
}

function applyHashes(db: DatabaseSync, wanted: ReadonlySet<string>): number {
  if (wanted.size === 0) return 0;
  const ids = (db.prepare("SELECT id FROM users").all() as Array<{ id: string }>).map((r) => r.id).filter((id) => wanted.has(hashId(id)));
  const del = db.prepare("DELETE FROM users WHERE id = ?");
  for (const id of ids) del.run(id);
  return ids.length;
}

export function createErasureLog(file: string, keepDays = DEFAULT_ERASURE_LOG_DAYS): ErasureLog {
  const read = (): Array<{ at: string; hash: string }> => {
    if (!existsSync(file)) return [];
    const out: Array<{ at: string; hash: string }> = [];
    for (const line of readFileSync(file, "utf8").split("\n")) {
      const m = /^(\d{4}-\d{2}-\d{2}T[\d:.]+Z)\t([0-9a-f]{64})$/.exec(line);
      if (m) out.push({ at: m[1]!, hash: m[2]! });
    }
    return out;
  };
  return {
    file,
    keepDays,
    record(userId, at = new Date()) {
      mkdirSync(dirname(file), { recursive: true });
      appendFileSync(file, `${at.toISOString()}\t${hashId(userId)}\n`);
      const fd = openSync(file, "r");
      try {
        fsyncSync(fd);
      } finally {
        closeSync(fd);
      }
    },
    apply(db) {
      return applyHashes(db, new Set(read().map((e) => e.hash)));
    },
    prune(now = new Date()) {
      const all = read();
      const cutoff = now.getTime() - keepDays * 86400_000;
      const keep = all.filter((e) => new Date(e.at).getTime() >= cutoff);
      if (keep.length === all.length) return 0;
      const tmp = `${file}.tmp-${process.pid}`;
      writeFileSync(tmp, keep.map((e) => `${e.at}\t${e.hash}\n`).join(""));
      renameSync(tmp, file);
      return all.length - keep.length;
    },
  };
}
