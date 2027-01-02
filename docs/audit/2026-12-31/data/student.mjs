// From repository root, after npm run build. Synthetic local browser and in-memory database only.
import { chromium, webkit } from 'playwright'
import { createApp } from '../../../../packages/api/src/app.ts'
import { createHttpServer } from '../../../../packages/api/src/server.ts'
import { openDb } from '../../../../packages/api/src/db.ts'
import { loadCourse } from '../../../../packages/api/src/course.ts'
import { newClassCode, createPreviewGate } from '../../../../packages/api/src/preview-gate.ts'
import assert from 'node:assert/strict'
const db = openDb(':memory:')
const invite = newClassCode('audit')
const gate = createPreviewGate(invite.entry, {db, secureCookies:false, audience:'students'})
const app = createApp({db, course:loadCourse()})
const server = createHttpServer(app, 'packages/web/dist', {gate})
await new Promise(r => server.listen(0, '127.0.0.1', r))
const baseURL = 'http://127.0.0.1:' + server.address().port
const engine = process.argv[2] === 'webkit' ? webkit : chromium
const browser = await engine.launch(engine === chromium && process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {})
try {
  console.log(engine.name(), browser.version())
  const ctx = await browser.newContext({baseURL,viewport:{width:390,height:844},serviceWorkers:'block'})
  ctx.setDefaultTimeout(35000)
  const tab = await ctx.newPage()
  const button = name => tab.getByRole('button',{name,exact:true})
  const click = name => button(name).click()
  const capture = async label => {
    if (process.env.CAPTURE) await tab.screenshot({path:process.env.CAPTURE+'/'+engine.name()+'-'+label+'.png',fullPage:true})
  }
  await tab.goto('/welcome')
  await tab.getByLabel('Class code').fill(invite.code)
  await click('Start learning')
  await tab.waitForURL('**/welcome')
  const fresh = async () => {
    await tab.goto('/onboarding')
    await tab.getByText('New to music theory',{exact:true}).click()
    await click('Try it as a guest')
    await tab.waitForURL('**/learn')
    return (await (await ctx.request.get('/api/me')).json()).user.id
  }
  const guestId = await fresh()
  const start = async data => {
    const paper = await (await ctx.request.post('/api/exams/1/start',{data:{seed:111,...data}})).json()
    assert.ok(paper.items,JSON.stringify(paper.error))
    await tab.goto('/exam/run/'+paper.id)
    return paper
  }
  const answer = async label => {
    await tab.getByRole('radio',{name:label,exact:true}).check()
    await click('Check')
  }
  const practice = await start({mode:'practice'})
  await click("Let's go")
  let dropped=false
  await tab.route('**/api/prep/attempts/*/answers',async route=>{
    if (dropped) return route.continue()
    dropped=true
    const res = await route.fetch()
    const live = await res.json()
    console.log('D02 server saved, original has message and reason',!!live.message,!!live.reason)
    await route.abort('failed')
  })
  assert.match(practice.items[0].item.music.textAlternative,/two semibreves/i)
  await answer('4')
  await button('Try again').waitFor()
  console.log('D02 rendered feedback after automatic retry',JSON.stringify(await tab.locator('.feedback').innerText()))
  await capture('practice-retry')
  await tab.goto('/settings')
  await button('Sign out').waitFor()
  await click('Sign out')
  await tab.waitForURL('**/welcome')
  console.log('D04 after guest sign out status',(await ctx.request.get('/api/me')).status())
  const replacement = await fresh()
  console.log('New guest',replacement!==guestId,'prior records in new export',(await (await ctx.request.get('/api/me/export')).json()).prepResponses.length)
  console.log('Former guest, surviving responses',db.prepare('select count(*) n from prep_responses where user_id=?').get(guestId).n,'remaining sessions',db.prepare('select count(*) n from sessions where user_id=?').get(guestId).n)
  const mock = await start({mode:'mock',timed:true})
  await button('Start the timer').waitFor()
  const live = async () => (await ctx.request.get('/api/prep/attempts/'+mock.id)).json()
  const before = (await live()).timing.remainingSeconds
  await new Promise(r=>setTimeout(r,4200))
  const after = (await live()).timing.remainingSeconds
  console.log('D09 server seconds left before touching Start the timer',before,after,'visible clocks',await tab.getByRole('timer').count())
  await capture('timer')
  await click('Start the timer')
  await answer('8')
  await tab.getByText('Answer saved',{exact:true}).waitFor()
  await click('Finish early…')
  await button("Keep going").waitFor()
  console.log('D08 unanswered per API',(await live()).items.filter(i=>!i.answered).length,'confirmation',await tab.locator('.player-body p').allTextContents())
  await capture('finish')
  await click('Keep going')
  if (await button('Check').isVisible()) {
    await answer('8')
    await tab.locator('.form-error').waitFor()
    console.log('D08 keep going',await tab.locator('.form-error').innerText(),'Continue buttons',await button('Continue').count())
    await capture('stuck')
  }
  await tab.reload()
  await click('Continue')
  console.log('D08 reload restores',await tab.locator('.question .eyebrow').innerText())
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
  db.close()
}
