// Repository root after npm ci. Real notation in an isolated narrow reading column.
import {readdirSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {build} from 'esbuild'
import {chromium,webkit} from 'playwright'
const examples=[]
for (const file of readdirSync('content/lessons').filter(f=>f.endsWith('.json')).sort()) {
  const lesson=JSON.parse(readFileSync('content/lessons/'+file))
  const id=lesson.lessonId
  examples.push([id,lesson.demonstration.music])
  lesson.explanation.forEach((b,i)=>{if(b.music)examples.push([id+'#'+i,b.music])})
}
const selected='G1-U1-L05 G1-U2-L06 G2-U1-L05 G2-U2-L06 G3-U1-L04 G3-U3-L01 G4-U1-L05 G4-U2-L03 G4-U3-L03 G5-U1-L03 G5-U2-L01 G5-U5-L05'.split(' ')
const code=await build({bundle:true,write:false,jsx:'automatic',loader:{'.woff2':'dataurl'},outfile:'notation.js',
  stdin:{loader:'tsx',resolveDir:resolve('packages/web/src'),contents:`
    import {createRoot} from 'react-dom/client'
    import {Notation} from './components/notation/Notation'
    const root=createRoot(document.querySelector('main'))
    window.loadCases=arr=>root.render(<>{arr.map(([id,music])=><section key={id}><strong>{id}</strong><Notation fragment={music}/></section>)}</>)
  `}})
for(const engine of [chromium,webkit]) {
  const browser=await engine.launch(engine===chromium&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})
  try {
    const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true})
    p.setDefaultTimeout(60000)
    await p.setContent('<main style="padding:12px"></main>')
    await p.addStyleTag({path:'packages/web/src/styles.css'})
    for(const f of code.outputFiles)if(f.path.endsWith('.css'))await p.addStyleTag({content:f.text})
    await p.addScriptTag({content:code.outputFiles[0].text})
    await p.evaluate(()=>document.fonts.load('24px Bravura'))
    for(const batch of [examples,examples.filter(([id])=>selected.includes(id))]) {
      await p.evaluate(arr=>window.loadCases(arr),batch)
      await p.waitForFunction(n=>document.querySelectorAll('svg').length===n,batch.length)
      await p.evaluate(()=>document.fonts.ready)
      console.log(engine.name(),await p.evaluate(()=>{
        const svgs=Array.from(document.querySelectorAll('svg'))
        const groups=Array.from(document.querySelectorAll('.notation-scroll'))
        return {count:svgs.length,unnamed:svgs.filter(s=>!s.getAttribute('aria-label')).length,
          scrollable:groups.filter(g=>g.scrollWidth>g.clientWidth+1).length,
          width:document.documentElement.scrollWidth}
      }))
    }
    if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE+'/'+engine.name()+'-gallery.png',fullPage:true})
  }finally{await browser.close()}
}
