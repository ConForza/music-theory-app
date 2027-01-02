// From repository root, run with node --import tsx. No network or persistent app data.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {createApp} from '../../../../packages/api/src/app.ts'
import {openDb} from '../../../../packages/api/src/db.ts'
import {Client, realCourse} from '../../../../packages/api/test/helpers.ts'
const course = realCourse()
const dir = mkdtempSync(join(tmpdir(),'theory-proof-'))
const file = join(dir,'audit.sqlite')
let db = openDb(file)
let app = createApp({db,course})
const ok = x => {assert.equal(x.status,200,JSON.stringify(x.body.error));return x.body}
const choice = (opts,label) => ({kind:'choice',optionId:opts.find(o=>o.label===label).id})
const send = (itemId,response) => ({attemptId:randomUUID(),itemId,response})
const member = n => ({displayName:n,email:n.toLowerCase()+'@example.org',password:randomUUID()})
try {
  const a = new Client(app), b = new Client(app), second = new Client(app)
  const ada = member('Ada')
  const bob = member('Bob')
  const learner = ok(await a.post('/api/auth/register',ada)).user.id
  ok(await b.post('/api/auth/register',bob))
  ok(await second.post('/api/auth/login',{email:ada.email,password:ada.password}))

  // Independently counted beats. Resolve the choice ID by its visible label only.
  const lesson = '/api/lessons/G1-U1-L01/'
  const labels = ['2','minim','4','3','1','semibreve','3','semibreve']
  const items = course.authoredItems('G1-U1-L01')
  const reply = (i,label=labels[i]) => send(items[i].id,choice(items[i].answer.options,label))
  console.log('Lesson opened on devices A, A2',ok(await a.post(lesson+'start')).run,ok(await second.post(lesson+'start')).run)
  const delayed = reply(0,'1')
  const first = reply(0)
  const responses = await Promise.all([a.post(lesson+'attempts',first),second.post(lesson+'attempts',first)])
  assert.deepEqual(responses.map(ok).map(x=>x.replayed).sort(),[false,true])
  assert.equal((await a.post(lesson+'attempts',{...delayed,attemptId:first.attemptId})).status,409)
  for(let i=1;i<labels.length;i++) assert.equal(ok(await second.post(lesson+'attempts',reply(i))).correct,true)
  const result = ok(await second.post(lesson+'complete'))
  const xp = ok(await a.get('/api/xp')).total
  assert.equal(ok(await a.post(lesson+'complete')).alreadyComplete,true)
  assert.equal(xp,ok(await a.get('/api/xp')).total)
  assert.equal(ok(await b.get('/api/me/export')).attempts.length,0)
  console.log('Run 1 first try correct',result.firstTryCorrect,'XP stable',xp,'other learner attempts 0, duplicate counted once, conflict 409')
  console.log('Replay opened on A2',ok(await second.post(lesson+'start')).run)
  const stale = await a.post(lesson+'attempts',delayed)
  console.log('D03 late device A answer received status',stale.status)
  console.log('A2 sees after resume',ok(await second.post(lesson+'start')).items[delayed.itemId])
  for(let i=0;i<labels.length;i++) assert.equal(ok(await second.post(lesson+'attempts',reply(i))).correct,true)
  console.log('A2 correct on all 8, reported first-try count',ok(await second.post(lesson+'complete')).firstTryCorrect)
  db.close()
  db = openDb(file)
  app = createApp({db,course})
  a.app = second.app = b.app = app
  const restored = ok(await a.get('/api/me/export'))
  console.log('Reopen file, attempts',restored.attempts.length,'completed',Boolean(restored.lessonProgress[0].completed_at))
  assert.equal(restored.user.id,learner)

  const paper = ok(await b.post('/api/exams/1/start',{mode:'practice',seed:111}))
  const path = '/api/prep/attempts/'+paper.id
  assert.equal((await a.get(path)).status,404)
  const q = paper.items[0].item
  assert.match(q.music.textAlternative,/two semibreves/i)
  console.log('D02 paper seed 111',q.id,q.music.textAlternative,'Choices',q.input.options.map(o=>o.label))
  const bad = q.input.options.find(o=>o.label!=='8')
  console.log('Two semibreves = 4 + 4 = 8 crotchet beats. Submitted',bad.label)
  for (let n=1;n<=3;n++) {
    const cmd = send(q.id,choice(q.input.options,bad.label))
    const live = ok(await b.post(path+'/answers',cmd))
    const replay = ok(await b.post(path+'/answers',cmd))
    assert.equal(live.correct,false)
    assert.equal(replay.replayed,true)
    console.log('Original',live)
    console.log('Retry after dropping reply',replay)
  }
  assert.equal(ok(await b.get(path)).items[0].attempts,3)
  console.log('Three distinct commands and three retries yielded three rows')
  console.log('Paper view by separate learner rejected, status 404')
  const race = member('Race')
  const raceSignup = () => new Client(app).post('/api/auth/register',race)
  const status = (await Promise.all([raceSignup(),raceSignup()])).map(x=>x.status).sort()
  console.log('D05 two simultaneous new sign-ups',status,'rows',db.prepare('SELECT COUNT(*) n FROM users WHERE email=?').get(race.email).n,'later duplicate',(await raceSignup()).status)
} finally {
  db.close()
  rmSync(dir,{recursive:true,force:true})
}
