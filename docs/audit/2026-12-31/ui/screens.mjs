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
  const ctx = await browser.newContext({baseURL,viewport:{width:390,height:844},hasTouch:true})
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
  assert.ok(guestId)
  const snapshot=async()=>tab.evaluate(()=>{
    const tabs=document.querySelector('.tabs'),r=tabs.getBoundingClientRect()
    const last=tabs.querySelector('a[href="/settings"]').getBoundingClientRect()
    return [r.top,r.bottom,last.top,last.bottom,document.documentElement.scrollWidth]
  })
  await tab.locator('.node-row').first().waitFor()
  for(const [width,height] of [[320,568],[390,844],[768,1024],[844,390],[932,355],[1024,768],[1280,800]]){
    await tab.setViewportSize({width,height})
    await tab.evaluate(()=>{document.querySelector('main').scrollTop=0;window.scrollTo(0,0)})
    await tab.waitForTimeout(300)
    const before=await snapshot()
    await tab.evaluate(()=>{document.querySelector('main').scrollTop=2200;window.scrollTo(0,2200)})
    await tab.waitForTimeout(400)
    console.log(width,height,before,await snapshot())
    if(width===932&&process.env.CAPTURE) await tab.screenshot({path:process.env.CAPTURE+'/'+engine.name()+'-landscape.png'})
  }
  await tab.setViewportSize({width:390,height:844})
  await tab.locator('.node-row button').nth(1).click()
  const modal=tab.getByRole('dialog')
  await modal.waitFor()
  await tab.waitForTimeout(350)
  console.log('dialog focused',await modal.evaluate(m=>m.contains(document.activeElement)))
  await tab.keyboard.press('Shift+Tab')
  console.log('focus inside after reverse tab',await modal.evaluate(m=>m.contains(document.activeElement)),await tab.evaluate(()=>document.activeElement.className))
  await tab.keyboard.press('Escape')
  await modal.waitFor({state:'hidden'})
  for(const n of [1,2]){
    await tab.goto('/practice/s.keyboard')
    for(const k of [48,58,'A tone']){
      if(typeof k==='number')await tab.locator('button[data-key="'+k+'"]').click()
      else await tab.getByRole('radio',{name:k,exact:true}).check()
      await click('Check')
      await button('Continue').waitFor()
      console.log('run',n,k,(await tab.locator('.feedback').innerText()).split('\n')[0])
      await click('Continue')
    }
    const score=tab.getByText(/of 3 right first time/)
    console.log(n,await score.innerText())
    await capture('round'+n)
  }
  if (engine === chromium) {
    await tab.evaluate(async()=>{await navigator.serviceWorker.ready})
    await tab.waitForFunction(()=>navigator.serviceWorker.controller!==null)
    console.log('Cache',await tab.evaluate(async()=>Promise.all((await caches.keys()).map(async key=>[key,...(await (await caches.open(key)).keys()).map(r=>new URL(r.url).pathname)]))))
    await ctx.setOffline(true)
    await tab.reload()
    console.log('offline',await tab.locator('h1').innerText())
    await ctx.setOffline(false)
    await tab.getByRole('link',{name:'Try again'}).click()
    await tab.locator('button[data-key="48"]').waitFor()
    console.log('same learner after reconnect',guestId===(await (await ctx.request.get('/api/me')).json()).user.id)
  }
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
  db.close()
}
