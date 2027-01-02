import { buildIndex, loadCurriculum } from "@mtp/curriculum";
import { generateItem, generatorTemplateIds, gradeItem, inputFor } from "@mtp/engine";
const { curriculum } = loadCurriculum();
const ix = buildIndex(curriculum);
// Anchor cases transcribed from working out seed 0. Use physical option order for the choice prompts.
// An offered best fit does not certify the wording. See README for the exceptions.
import { readFileSync } from "node:fs";
const chosen = Object.fromEntries(readFileSync("choices.tsv","utf8").trim().split("\n").slice(1).map(line=>{
  const [id,,slot,label]=line.split("\t");
  return [id,{slot:Number(slot),label}];
}));
const staff=pitch=>({kind:"staff-position",pitch});
const sig=(...ps)=>({kind:"key-signature",accidentals:ps.map(pitch=>({pitch}))});
const key=k=>({kind:"key-name",key:k});
const triad=s=>({kind:"chord-notes",pitches:s.split(" ")});
const orn=sign=>({kind:"ornament",sign});
const answer={
 "g1.note-write":staff("A4"),"g1.keyboard":{kind:"keyboard",key:53,spelling:"F4"},
 "g1.key-signature":key("D major"),"g1.tonic-triad":triad("C4 E4 G4"),
 "g1.note-place":staff("F5"),"g1.accidental-write":staff("A#2"),"g1.key-write":sig("F#5"),
 "g2.ledger-write":staff("A3"),"g2.key-signature":sig("Bb2"),"g2.relative-key":key("C major"),
 "g2.tonic-triad":triad("D4 F#4 A4"),"g2.ledger-place":staff("G3"),
 "g3.key-signature":sig("F#5","C#5"),"g3.tonic-triad":triad("C4 E4 G4"),
 "g3.ledger-place":staff("C6"),"g3.octave-sound":staff("D2"),
 "g4.alto-write":staff("D4"),"g4.same-pitch":staff("F4"),"g4.key-signature":key("D major"),
 "g4.chromatic-scale":{kind:"pitch-sequence",pitches:"F4 Gb4 G4 Ab4 A4 Bb4 B4 C5 Db5 D5 Eb5 E5 F5".split(" ")},
 "g4.primary-triad":triad("C4 E4 G4"),"g4.ornament-name":orn("appoggiatura"),
 "g4.double-write":staff("Cx4"),"g4.chord-build":triad("Bb3 Db4 F4"),
 "g5.key-signature":key("B minor"),"g5.chord-build":triad("Bb2 Db3 Gb3"),
 "g5.ornament-replace":orn("appoggiatura"),"g5.tenor-write":staff("F3"),
};
const melody=(beat,pitch,k)=>[beat,{kind:"pitch",pitch},key(k)];
const chord=(roman,inversion="a")=>({kind:"chord-name",roman,inversion});
const iv=(quality,number)=>({kind:"interval-name",quality,number});
const composite={
 "g1.melody":melody(3,"F","F major"),"g2.melody":melody(3,"G","G major"),
 "g3.melody":melody(3,"Bb","Bb major"),"g3.upbeat-facts":melody(1,"C#","A major"),
 "g4.chord-in-passage":[chord("I"),chord("V"),chord("IV")],
 "g4.passage":[1,iv("m",3),4],"g4.chord-root":[1,2],"g4.passage-directions":[1,4,orn("turn")],
 "g5.score":[3,2,chord("IV"),3],"g5.chord-in-passage":[chord("I"),chord("V"),chord("I")],
 "g5.cadence-find":[2,3],"g5.cadential-six-four":[chord("I","c"),chord("V"),1],
 "g5.score-melody":[2,4,2,iv("M",6)],
};
const event=(value,dots=0,kind="note")=>({kind,duration:{value,dots}});
const rest=(value,dots)=>event(value,dots,"rest");
const q=event("quaver"),s=event("semiquaver"),c=event("crotchet"),h=event("minim"),rq=rest("quaver");
const beam=(...es)=>es.map((e,i)=>({...e,beam:i===0?"begin":i===es.length-1?"end":"continue"}));
const triplet={kind:"tuplet",actual:3,normal:2,events:beam(q,q,q)};
const rhythms={
 "g1.tie-dot":[event("semibreve",1)],"g1.bar-complete":[c],"g1.bar-fix":[rest("crotchet"),...beam(q,q),...beam(q,q)],
 "g2.bar-complete":[h,h,h],"g2.triplet":[c,c,triplet],"g2.rest-grouping":[q,rq,rq],"g2.rest-fix":[q,rq,rq,q],
 "g3.bar-complete":[event("crotchet",1)],"g3.compound-rest-write":[rest("crotchet",1),rest("crotchet",1)],
 "g4.duplet":[c,triplet,c],"g4.breve-bar":[event("breve")],"g4.double-dot-bar":[c],
 "g5.bar-complete":[c,c,c],"g5.division-write":[{kind:"tuplet",actual:9,normal:8,events:beam(...Array(9).fill(s))}],
 "g5.rewrite-metre":[...beam(s,s,s,s),c,...beam(q,s,s)],
};
// Breakpoints in events per beat or named beat group. 0 = leave the next event unbeamed.
const groups={"g1.grouping":[3,4],"g2.note-grouping":[0,3,2,2],"g3.compound-grouping":[0,0,0,0,0,0,3],
 "g3.demisemi-regroup":[3,6,4],"g4.regular-grouping":[3,2,2,4],"g5.irregular-grouping":[3,4]};
const choice=(input,n)=>({kind:"choice",optionId:input.options[n-1].id});
console.log("template\tseed\taccepted_expected\trejected_alternatives\tresponse");
for(const id of generatorTemplateIds(ix)){
 const {item}=generateItem(ix,id,0),input=inputFor(ix,item),k=id.slice(2);
 let r=answer[k], wrong=[];
 if(input.kind==="choice"){
   const {slot,label}=chosen[id];
   if(input.options[slot-1].label!==label) throw Error("Anchor changed "+id);
   r=choice(input,slot);
   wrong=input.options.flatMap((_,i)=>i+1===slot?[]:[choice(input,i+1)]);
 }
 if(composite[k]){
   const parts=Object.fromEntries(input.parts.map(({id,input},i)=>{
     const x=composite[k][i];return [id,typeof x==="number"?choice(input,x):x];
   }));
   r={kind:"composite",parts};
   for(const {id} of input.parts){const other={...parts};delete other[id];wrong.push({kind:"composite",parts:other})}
 }
 if(rhythms[k]||groups[k]){
   const events=[...(input.given??[]),...(rhythms[k]??[])];
   if(groups[k]){
     const remaining=[...input.measures[0].events];
     for(const n of groups[k])events.push(...(n?beam(...remaining.splice(0,n)):[remaining.shift()]));
     if(remaining.length)throw Error("Missing events in "+k);
   }
   r={kind:"rhythm",measures:[{events}]};
   wrong=[{kind:"rhythm",measures:[{events:[...events,c]}]}];
 }
 if(!r)continue;
 const g=gradeItem(ix,item,r);
 if(!g.correct)console.error(id,g.reason,r);
 const rejected=wrong.filter(x=>!gradeItem(ix,item,x).correct).length;
 if(rejected!==wrong.length)console.error(id,"Accepted alternative",rejected,wrong.length);
 console.log([id,0,g.correct,rejected,JSON.stringify(r)].join("\t"));
}
