// From repository root, using node --import tsx. Disposable local data only.
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,basename} from 'node:path'
import {randomUUID,createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {openDb} from '../../../../packages/api/src/db.ts'
import {createUser,createSession,deleteUser,hashPassword} from '../../../../packages/api/src/auth.ts'
import {resetPassword} from '../../../../packages/api/scripts/reset-password.ts'
import {takeSnapshot,restoreAtStartup,listSnapshots} from '../../../../packages/api/src/backups.ts'
import {createErasureLog} from '../../../../packages/api/src/erasures.ts'
import {verifyDb} from '../../../../packages/api/src/db-snapshot.ts'
import {studentReleaseProblem} from '../../../../packages/api/src/config.ts'
import {retentionPolicyFromEnv,runRetention} from '../../../../packages/api/src/retention.ts'
import {newClassCode} from '../../../../packages/api/src/preview-gate.ts'
import {noticeRevision,privacySettingsFromEnv,privacyPage} from '../../../../packages/api/src/privacy.ts'
const dir=mkdtempSync(join(tmpdir(),'mtp-rehearsal-'))
const digest=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
try {
  const file=join(dir,'live.sqlite')
  const settings={dir:join(dir,'snapshots'),keep:14}
  const log=createErasureLog(join(dir,'erasures.log'))
  const db=openDb(file)
  const enrol=async displayName=>createUser(db,{displayName,email:displayName.toLowerCase()+'@example.org',passwordHash:await hashPassword(randomUUID())})
  const a=await enrol('Ada'), b=await enrol('Bob')
  createSession(db,a.id)
  createSession(db,b.id)
  db.prepare('UPDATE profiles SET selected_grade=3 WHERE user_id=?').run(a.id)
  const snap=takeSnapshot(file,settings,'daily')
  assert.equal(verifyDb(snap.file).ok,true)
  console.log('Verified live WAL snapshot users and migrations',snap.users,snap.migrations)
  log.record(b.id)
  deleteUser(db,b.id)
  db.prepare('UPDATE profiles SET selected_grade=5 WHERE user_id=?').run(a.id)
  db.close()
  const time=new Date()
  const proof=[time.toISOString(),digest(snap.file),digest(log.file)].join('/')
  const restore=(target,s=settings)=>restoreAtStartup(target,s,basename(snap.file),log,time,proof)
  const target=join(dir,'unreadable.sqlite')
  writeFileSync(target,'Synthetic damaged database')
  const before=digest(target)
  try {restore(target)} catch(e) {console.log('D06 same path restore',e.message.replaceAll(dir,'<temp>'))}
  assert.equal(before,digest(target))
  console.log('D06 target unchanged, restoring to isolated clean path instead')
  const fresh=join(dir,'fresh.sqlite')
  assert.ok(restore(fresh).startsWith('RESTORED'))
  const restored=openDb(fresh)
  assert.equal(restored.prepare('SELECT COUNT(*) n FROM users').get().n,1)
  assert.equal(restored.prepare('SELECT COUNT(*) n FROM users WHERE id=?').get(b.id).n,0)
  assert.equal(restored.prepare('SELECT count(*) n FROM sessions').get().n,0)
  assert.equal(restored.prepare('SELECT count(*) n FROM users WHERE password_hash IS NOT NULL').get().n,0)
  assert.equal(restored.prepare('SELECT selected_grade FROM profiles WHERE user_id=?').get(a.id).selected_grade,3)
  assert.equal(restored.prepare('PRAGMA foreign_key_check').all().length,0)
  restored.close()
  assert.match(restore(fresh),/already restored/)
  await resetPassword(fresh,a.email)
  const reopened=openDb(fresh)
  assert.equal(reopened.prepare('SELECT count(*) n FROM users WHERE password_hash IS NOT NULL').get().n,1)
  reopened.close()
  console.log('One retained learner in grade 3, other learner erased, zero sessions, all passwords revoked before operator reset, repeated restore skipped')
  // A second snapshot and healthy in-place target for the normal rollback path.
  const second=takeSnapshot(file,settings,'daily')
  const at=new Date()
  const key=[at.toISOString(),digest(second.file),digest(log.file)].join('/')
  assert.match(restoreAtStartup(file,settings,basename(second.file),log,at,key),/^RESTORED/)
  assert.equal(listSnapshots(settings.dir,'prerestore').length,1)
  console.log('Healthy target backup plus in-place recovery passed')
  const env={MTP_AUDIENCE:'students',MTP_PREVIEW_GATE:'1',MTP_PREVIEW_ACCESS:newClassCode('audit').entry,
    MTP_PRIVACY_CONTACT:'test@example.org',MTP_PRIVACY_OPERATOR:'Synthetic',MTP_SECURE_COOKIES:'1',MTP_BACKUP_DIR:settings.dir}
  env.MTP_PRIVACY_NOTICE_APPROVED=time.toISOString().slice(0,10)+'/'+noticeRevision(privacySettingsFromEnv(env))
  assert.equal(studentReleaseProblem(env),null)
  const html=privacyPage(privacySettingsFromEnv(env))
  console.log('D07 student-mode notice approved. Basis terms present?',/lawful basis|legal basis|legitimate interests|contract|consent/i.test(html))
  const short={...env,MTP_GUEST_RETENTION_DAYS:'1',MTP_GUEST_RETENTION_APPROVED:'owner-approved'}
  assert.ok(studentReleaseProblem(short))
  short.MTP_PRIVACY_NOTICE_APPROVED=time.toISOString().slice(0,10)+'/'+noticeRevision(privacySettingsFromEnv(short))
  assert.equal(studentReleaseProblem(short),null)
  const guest=openDb(':memory:')
  const g=createUser(guest,{displayName:'Guest'})
  createSession(guest,g.id)
  const report=runRetention(guest,retentionPolicyFromEnv(short),{now:new Date(Date.now()+3*86400_000)})
  console.log('D07 changed retention rejected before renewed approval. With 1-day retention approved, 3-day inactive guest deleted?',report.guests.deleted)
  guest.close()
} finally { rmSync(dir,{recursive:true,force:true}) }
