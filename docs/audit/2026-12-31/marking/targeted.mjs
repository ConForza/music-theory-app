import { buildIndex, loadCurriculum } from "@mtp/curriculum";
import { generateItem, generatorTemplateIds, gradeItem, inputFor, solutionFor } from "@mtp/engine";
const { curriculum } = loadCurriculum();
const ix = buildIndex(curriculum);
function probe(id,seed,...responses) {
 const {item}=generateItem(ix,'t.'+id,seed);
 console.log(id,seed,item.prompt);
 console.log("Hints",item.hints.join(" / "));
 console.log(solutionFor(ix,item));
 for(const r of responses)console.log(JSON.stringify(r),JSON.stringify(gradeItem(ix,item,r)));
}
const seq=text=>({kind:"pitch-sequence",pitches:text.split(" ")});
probe("g2.scale-build-minor",1,seq("D5 C#5 Bb4 A4 G4 F4 E4 D4"),seq("D5 C5 Bb4 A4 G4 F4 E4 D4"));
probe("g4.enharmonic",0,...["D#","F","Dx","Fb"].map(pitch=>({kind:"pitch",pitch})));
probe("g4.chromatic-scale",0,seq("F4 F#4 G4 G#4 A4 A#4 B4 C5 C#5 D5 D#5 E5 F5"));
probe("g5.division-write",0);
for (const id of ['g4.degree-name','g4.chord-passage-pick','g4.chord-in-passage','g5.division-write','g3.upbeat-facts']){
 const failures=[]
 for(let s=0;s<128;s++){
  const {item}=generateItem(ix,'t.'+id,s)
  if(id==='g4.degree-name'&&/^Which degree of the scale is the (dominant|mediant)/.test(item.prompt))failures.push(s)
  if(item.score&&id.startsWith('g4.chord')){
   const st=item.score.staves
   if(st[0].music.measures.some((_,j)=>!st.some(t=>t.music.measures[j].events.some(e=>e.label))))failures.push(s)
  }
  if(id==='g5.division-write'&&item.prompt.includes('one minim')&&item.prompt.includes('/4')&&item.hints[0].includes("one beat"))failures.push(s)
  if(id==='g3.upbeat-facts'&&item.music.measures[0].events.length===Number(item.music.timeSignature[0])&&item.music.measures[0].events.every(e=>e.duration.value==='crotchet'))failures.push(s)
  if(!s) console.log(id,item.prompt,JSON.stringify(item.answer.options??[]))
 }
 console.log(id,failures.length,failures.slice(0,6))
}
probe("g2.minor-facts",4,{kind:"choice",optionId:"7"});
probe("g2.minor-facts",5,{kind:"choice",optionId:"C"});
for(const id of ['g2.melody','g3.melody','g3.upbeat-facts']){
 const {item}=generateItem(ix,'t.'+id,0)
 console.log(id,item.prompt,item.music.textAlternative,item.hints,item.answer.parts.map(p=>p.prompt))
}
