// Repository root: node --import tsx docs/audit/2026-12-31/audio.mjs [browser]
// Reference clock uses one printed unit per beat, three in compound metre, at 84.
// Independent of curriculum/music. This tests the renderer's timeline, not speakers.
import {readFileSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {playbackEvents} from '../../../packages/web/src/components/notation/layout.ts'
import {build} from 'esbuild'
import {chromium,webkit} from 'playwright'
const folder='content/lessons/'
const lengths={breve:2,semibreve:1,minim:.5,crotchet:.25,quaver:.125,semiquaver:1/16,demisemiquaver:1/32}
const pitches={C:0,D:2,E:4,F:5,G:7,A:9,B:11}
const pitch=p=>pitches[p[0]]+12*Number(p.at(-1))+({'':0,b:-1,bb:-2,'#':1,'##':2,x:2})[p.slice(1,-1)]
let total=0,events=0,bad=[],ties=0,tuplets=0,rests=0
const test=(f,id)=>{
  total++
  const [n,d]=(f.timeSignature||'4/4').split('/').map(Number)
  const sec=(60/84)*d/([6,9,12].includes(n)?3:1)
  let now=0,carry=false
  const expected=[]
  function visit(e,scale=1){
    if(e.kind==='tuplet'){tuplets++; for(const sub of e.events) visit(sub,scale*e.normal/e.actual);return}
    const duration=e.duration
    const time=sec*scale*(e.wholeBar?n/d:lengths[duration.value]*(2-2**(-duration.dots)))
    if(e.kind==='rest')rests++
    else if(carry){ties++;expected.at(-1).dur+=time}
    else expected.push({at:now,dur:time,semis:(e.notes||[e]).map(p=>pitch(p.pitch)+12*(f.octaveShift||0))})
    carry=e.tieToNext
    now+=time
  }
  for(const m of f.measures){for(const e of m.events)visit(e)}
  const actual=playbackEvents(f)
  events+=expected.length
  const i=expected.findIndex((e,i)=> !actual[i] || !(Math.abs(e.at-actual[i].at)<1e-7 && Math.abs(e.dur-actual[i].dur)<1e-7) || JSON.stringify(e.semis)!==JSON.stringify(actual[i].semis))
  if(i!==-1||actual.length!==expected.length)bad.push([id,i,expected[i],actual[i]])
}
for(const file of readdirSync(folder).filter(x=>x.endsWith('.json')).sort()){
  const l=JSON.parse(readFileSync(folder+file))
  l.explanation.forEach((b,i)=>{if(b.music)test(b.music,file+'#'+i)})
  test(l.demonstration.music,file+'#demo')
}
console.log(JSON.stringify({total,events,ties,tuplets,rests,bad},null,2))
if(process.argv[2]==='browser'){
  const result=await build({bundle:true,write:false,jsx:'automatic',outfile:'audit.js',loader:{'.woff2':'dataurl'},stdin:{loader:'tsx',resolveDir:resolve('packages/web/src'),contents:`
    import {createRoot} from 'react-dom/client'
    import {Teach} from './pages/LessonSteps'
    import l from '../../../content/lessons/G5-U3-L05.json'
    createRoot(document.getElementById("case")).render(<Teach lesson={l} onNext={()=>{}} />)
  `}})
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch(engine===chromium && process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {})
    try{
      const page=await browser.newPage({viewport:{width:390,height:844}})
      await page.setContent('<main style="padding:16px" id="case"></main>')
      await page.addStyleTag({path:'packages/web/src/styles.css'})
      await page.evaluate(()=>{
        window.notes=[]
        const start=OscillatorNode.prototype.start
        OscillatorNode.prototype.start=function(t){
          window.ctx=this.context
          if(this.type==='triangle')window.notes.push([this.frequency.value,t,this.context.state])
          return start.call(this,t)
        }
      })
      for(const file of result.outputFiles)if(file.path.endsWith('.css'))await page.addStyleTag({content:file.text})
      await page.addScriptTag({content:result.outputFiles[0].text})
      await page.evaluate(()=>document.fonts.load('24px Bravura'))
      const btn=page.getByRole('button',{name:'Listen'})
      await btn.click()
      await page.evaluate(()=>document.fonts.ready)
      console.log(engine.name(),browser.version(),await page.evaluate(()=>window.notes))
      await btn.click()
      console.log('attacks scheduled after second click',await page.evaluate(()=>window.notes.length))
      await page.waitForTimeout(400)
      console.log('after 400 ms',await page.evaluate(()=>[window.ctx.state,window.ctx.currentTime]))
      if(engine===chromium&&process.env.CAPTURE)await page.locator('.teach-notation').screenshot({path:process.env.CAPTURE+'/clarinet.png'})
    }finally{await browser.close()}
  }
}
