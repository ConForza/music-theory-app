// From repository root, after npm run build. Synthetic local browser and in-memory database only.
import { chromium, webkit } from 'playwright'
import { createApp } from '../../../../packages/api/src/app.ts'
import { createHttpServer } from '../../../../packages/api/src/server.ts'
import { openDb } from '../../../../packages/api/src/db.ts'
import { loadCourse } from '../../../../packages/api/src/course.ts'
import { newClassCode, createPreviewGate } from '../../../../packages/api/src/preview-gate.ts'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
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
  const credentials = {}
  for (const displayName of ['Ada','Bob']) {
    const ctx = await browser.newContext({baseURL})
    const data = {email:displayName.toLowerCase()+'@example.org',password:randomUUID()}
    credentials[displayName] = data
    const gateLogin = await ctx.request.post('/preview/signin',{form:{password:invite.code},maxRedirects:0})
    assert.equal(gateLogin.status(),303)
    assert.equal((await ctx.request.post('/api/auth/register',{data:{...data,displayName}})).status(),200)
    assert.equal((await ctx.request.patch('/api/me/profile',{data:{experience:'some',onboarded:true,selectedGrade:1}})).status(),200)
    await ctx.close()
  }
  const ctx = await browser.newContext({baseURL})
  ctx.setDefaultTimeout(30000)
  const click = (page,name) => page.getByRole('button',{name,exact:true}).click()
  const signin = async (tab,person) => {
    const c = credentials[person]
    await tab.goto('/signin')
    await tab.getByLabel('Email').fill(c.email)
    await tab.getByLabel('Password').fill(c.password)
    await click(tab,'Sign in')
    await tab.waitForURL('**/learn')
  }
  const a = await ctx.newPage()
  await a.goto('/welcome')
  await a.getByLabel('Class code').fill(invite.code)
  await click(a,'Start learning')
  await a.waitForURL('**/welcome')
  await signin(a,'Ada')
  await a.goto('/settings')
  const name = a.getByLabel('Nickname',{exact:true})
  assert.equal(await name.inputValue(),'Ada')
  const b = await ctx.newPage()
  await b.goto('/settings')
  if (process.argv.includes('--remove-code')) {
    await click(b,'Sign out and remove the class code from this device')
    await b.getByLabel('Class code').fill(invite.code)
    await click(b,'Start learning')
  } else {
    await click(b,'Sign out')
  }
  await b.waitForURL('**/welcome')
  await signin(b,'Bob')
  await a.bringToFront()
  console.log('Old tab shows',await name.inputValue())
  const wait = a.waitForEvent('download')
  await click(a,'Download my data')
  const file = JSON.parse(await readFile(await (await wait).path(),'utf8'))
  console.log('Export belongs to',file.user.displayName)
  await name.fill('Ada2')
  const patched = a.waitForResponse(r=>r.url().endsWith('/api/me/profile') && r.request().method()==='PATCH')
  await click(a,'Save nickname')
  await patched
  await b.goto('/settings')
  console.log('Bob tab nickname after reload',await b.getByLabel('Nickname',{exact:true}).inputValue())
  for(const [original,c] of Object.entries(credentials)) {
    console.log(original,'stored as',db.prepare('SELECT display_name FROM users WHERE email=?').get(c.email).display_name)
  }
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
  db.close()
}
