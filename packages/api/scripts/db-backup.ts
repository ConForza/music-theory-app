/**
 * SQLite-consistent backup, verify and restore (issue #24; staged restore for the student release). See src/db-snapshot.ts.
 *
 *   backup  <db> <dest>   snapshot to a private temporary file, verify, then publish as <dest> (never overwrites)
 *   verify  <file>        integrity_check, foreign_key_check, migrations known and in order, expected tables and columns, row counts
 *   restore <backup> <db> --service-stopped
 *                         verify the backup; stage a copy next to <db>; end every sign-in session in it and erase again every account in
 *                         the erasure log; verify; then swap it in (the old database and its WAL are kept as <db>.before-restore-<time>)
 *
 * Restore requires a current independent erasure ledger and MTP_RESTORE_COVERAGE (see the student release runbook).
 * The service must be stopped. All restored account passwords need a verified operator reset.
 */
import { dirname, join } from "node:path";
import { backupDb, restoreDb, verifyDb, type Verification } from "../src/db-snapshot.ts";
import { createErasureLog, recoveryCoverage } from "../src/erasures.ts";

export { backupDb, restoreDb, verifyDb, type Verification };

function main(argv: string[]): number {
  const [cmd, a, b, flag] = argv;
  const show = (v: Verification) => console.log(v.ok ? `OK: ${v.migrations} migrations, ${v.users} users, integrity ok` : `FAILED: ${v.problems.join("; ")}`);
  try {
    if (cmd === "backup" && a && b) {
      const v = backupDb(a, b);
      show(v);
      return v.ok ? 0 : 1;
    }
    if (cmd === "verify" && a) {
      const v = verifyDb(a);
      show(v);
      return v.ok ? 0 : 1;
    }
    if (cmd === "restore" && a && b) {
      if (flag !== "--service-stopped") throw new Error("restore needs --service-stopped: confirm the service is stopped (two writers corrupt writes).");
      const logFile = process.env.MTP_ERASURE_LOG || join(dirname(b), "erasures.log");
      const coverage = recoveryCoverage(createErasureLog(logFile), process.env.MTP_RESTORE_COVERAGE);
      coverage.verifyBackup(a);
      let erased = 0;
      const v = restoreDb(a, b, { verifyStaged: coverage.verifyBackup, reconcile: (db) => void (erased = coverage.apply(db)) });
      console.log(`Every sign-in session and previously stored password in the restored copy was revoked. ${erased} erased account(s) were removed again.`);
      show(v);
      return v.ok ? 0 : 1;
    }
  } catch (e) {
    console.error((e as Error).message);
    return 1;
  }
  console.error("Usage: db-backup.ts backup <db> <dest> | verify <file> | restore <backup> <db> --service-stopped");
  return 2;
}

if (process.argv[1]?.endsWith("db-backup.ts")) process.exit(main(process.argv.slice(2)));
