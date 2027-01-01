import { buildIndex, loadCurriculum } from "@mtp/curriculum";
import { generateItem, gradeItem, inputFor } from "@mtp/engine";
const { curriculum } = loadCurriculum();
const ix = buildIndex(curriculum);
// Run from this directory. Real React component + server grader, no server or storage.
import { chromium, webkit } from "playwright";
import { build } from "esbuild";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
const web = resolve("../../../../packages/web/src");
const code = await build({ bundle:true, outfile:"probe.js", write:false, jsx:"automatic", loader:{".woff2":"dataurl"},
  stdin:{loader:"tsx", resolveDir:web, contents:`
  import { createRoot } from 'react-dom/client';
  import { useState } from 'react';
  import { AnswerInput } from './components/exercise/AnswerInput';
  import { ScoreView } from './components/notation/Notation';
  const root=createRoot(document.getElementById('app'));
  function Case({item}) {
    const [r,set]=useState(null);
    return <main style={{padding:16}}><p>{item.prompt}</p>{item.score && <ScoreView score={item.score}/>}<AnswerInput input={item.input} value={r}
      disabled={false} onChange={x=>{window.answer=x;set(x)}}/></main>
  }
  window.openCase=item=>root.render(<Case key={item.id} item={item}/>);
`}});
for(const engine of [chromium,webkit]){
  const browser=await engine.launch(engine===chromium && process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM}:{});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
    page.setDefaultTimeout(20000);
    page.on("pageerror",e=>console.error(e));
    await page.setContent('<div id="app"></div>');
    await page.addStyleTag({content:readFileSync(web+'/styles.css','utf8')});
    await page.addStyleTag({content:code.outputFiles[1].text});
    await page.addScriptTag({content:code.outputFiles[0].text});
    const show = async (id,seed) => {
      const {item}=generateItem(ix,"t."+id,seed);
      await page.evaluate(x=>window.openCase(x),{prompt:item.prompt,score:item.score,input:inputFor(ix,item),id:item.id});
      await page.getByText(item.prompt,{exact:true}).waitFor();
      return item;
    };
    const log=async (item,action)=>{
      const r=await page.evaluate(()=>window.answer);
      console.log(engine.name(),item.templateId,item.seed,action,JSON.stringify(r),JSON.stringify(gradeItem(ix,item,r)));
    };
    const item=await show('g1.key-write',0);
    await page.getByLabel("natural (no sharp or flat)", {exact:true}).press("Space");
    const stave=page.getByRole("slider");
    await stave.focus();
    while(Number(await stave.getAttribute("aria-valuenow"))<8) await stave.press("ArrowUp");
    await stave.press("Enter");
    await log(item,"Natural at F5");
    await page.locator("summary").click();
    for(const v of ["F5","Fx5","F#5","Fb5"]){
      await page.locator("input[type=text]").fill(v);
      await page.getByText("Write these notes").click();
      await log(item,v);
      if(v==="F5" && process.env.CAPTURE) await page.locator("main").screenshot({path:engine.name()+"-F5.png"});
    }
    const zero=await show('g2.key-signature',1);
    await page.locator("summary").click();
    await page.locator("input[type=text]").fill("F#5");
    await page.getByText("Write these notes").click();
    await log(zero,"F#5");
    await page.getByText("No sharps or flats",{exact:true}).click();
    await log(zero,"Empty");
    const passage=await show('g4.chord-passage-pick',0);
    if(process.env.CAPTURE) await page.locator("main").screenshot({path:engine.name()+"-passage.png"});
    await page.getByRole("radio",{name:"Chord A",exact:true}).check();
    await log(passage,"Chord A");
    for(const width of [320,1280]){
      await page.setViewportSize({width,height:width===320?568:800});
      const single=await show("g1.note-write",0);
      const staff=page.getByRole("slider").locator("svg");
      await staff.scrollIntoViewIfNeeded();
      // Solve A4 from bottom line and clef, then transform the staff position to display coordinates.
      const coord=await staff.evaluate(el=>{
        const top=el.viewBox.baseVal.y, h=el.viewBox.baseVal.height;
        const rect=el.getBoundingClientRect();
        return {x:rect.left+rect.width*.7,top,h,offset:rect.top,height:rect.height};
      });
      const clef=inputFor(ix,single).clef;
      const y=pos=>coord.offset+(-pos/2-coord.top)/coord.h*coord.height;
      const pos=clef==="treble"?3:15;
      await page.mouse.move(coord.x,y(4));await page.mouse.down();
      await page.mouse.move(coord.x,y(pos));await page.mouse.up();
      await log(single,width+" drag from middle line to A4");
      if(width===320)await page.touchscreen.tap(coord.x,y(pos));
      else await page.mouse.click(coord.x,y(pos));
      await log(single,width+" direct A4");
      for(const [id,text] of [["g2.ledger-place","G3"],["g3.ledger-place","C6"],["g4.alto-write","D4"],["g4.double-write","Cx4"],["g4.chord-build","Bb3 Db4 F4"],["g5.tenor-write","F3"],["g5.chord-build","Bb2 Db3 Gb3"]]){
        const example=await show(id,0);
        await page.locator("summary").click();
        await page.locator("input[type=text]").fill(text);
        await page.getByText("Write these notes").click();
        await log(example,width+" typed "+text);
      }
    }
  }finally{await browser.close()}
}
