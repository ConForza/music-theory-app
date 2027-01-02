import { buildIndex, loadCurriculum } from "@mtp/curriculum";
import { generateItem, generatorTemplateIds, gradeItem, inputFor } from "@mtp/engine";
const { curriculum } = loadCurriculum();
const ix = buildIndex(curriculum);
// Independent calculations use prompt parameters, displayed notes or offered options.
// The distribution metrics explicitly count the engine's keyed options, not truth.
const abc="CDEFGAB", natural=[0,2,4,5,7,9,11], sign=["bb","b","","#","x"];
const ascii=s=>s.replaceAll("♭","b").replaceAll("♯","#").replaceAll("𝄪","x").replaceAll("𝄫","bb");
const pos=p=>+p.at(-1)*7+abc.indexOf(p[0]);
const abs=d=>Math.floor(d/7)*12+natural[d%7];
const num=p=>abs(pos(p))+sign.indexOf(p.slice(1,-1))-2;
const spell=(d,n)=>abc[d%7]+(sign[n-abs(d)+2]??"?")+Math.floor(d/7);
const move=(p,letters,semitones)=>spell(pos(p)+letters,num(p)+semitones);
const mode=(key,form,down)=>key.endsWith("major")?natural:
  [0,2,3,5,7,form==="melodic"&&!down?9:8,(form==="melodic"&&down)||form==="natural"?10:11];
function scale(first,key,form,dir) {
  const down=dir==="descending", tonic=down?move(first,-7,-12):first;
  const line=reverse=>[...mode(key,form,reverse),12].map((n,i)=>move(tonic,i,n));
  return down?line(true).reverse():dir==="ascending-descending"?[...line(false),...line(true).reverse().slice(1)]:line(false);
}
function triad(key,roman) {
  const pitches=scale(key.split(' ')[0]+"4",key,"harmonic","ascending");
  return [0,2,4].map(i=>pitches[(i+({I:0,ii:1,IV:3,V:4})[roman])%7].slice(0,-1));
}
function interval(p,q){
  const d=pos(q)-pos(p), adjustment=num(q)-num(p)-abs(d);
  return {number:d+1,quality:([0,3,4].includes(d%7)?["d","P","A"]:["m","M","A"])[1+adjustment]??"d"};
}
const duration=e=>e.kind==="tuplet"?sum(e.events)*e.normal/e.actual:
  ({breve:8,semibreve:4,minim:2,crotchet:1,quaver:0.5,semiquaver:0.25,demisemiquaver:0.125})[e.duration.value]*[1,1.5,1.75][e.duration.dots??0];
const sum=events=>events.reduce((s,e)=>s+duration(e),0);
const readPitch=(m)=>{
  const key=(m.showKeySignature && m.key)||"C major";
  const sig=scale(key.split(' ')[0]+"4",key,"natural","ascending");
  let carry, first;
  for(const bar of m.measures){
    const signs={};
    for(const e of bar.events){
      if(!e.pitch){carry=null;continue}
      const l=e.pitch[0],o=e.pitch.at(-1);
      if(e.writtenAccidental) signs[l+o]=({sharp:"#",flat:"b",natural:"","double-flat":"bb","double-sharp":"x"})[e.writtenAccidental];
      const s=signs[l+o]??sig.find(p=>p[0]===l).slice(1,-1);
      const pitch=carry??l+s+o;
      carry=e.tieToNext?pitch:null;
      if(e.label) return pitch;
      first??=pitch;
    }
  }
  return first;
};
const out=msg=>console.error(msg);
const serial=JSON.stringify;
const seeds=[...Array(45).keys(),2147483647];
const totals={};
console.log("template\tsamples\tcontrols\tstimuli\tordered_forms\tkeyed_choice_positions_1_based\tindependent_checks\tverdicts\tother_checks");
for(const id of generatorTemplateIds(ix)){
  const stimuli=new Set(),forms=new Set(),controls=new Set(),positions=[],tests=new Set();
  let verdicts=0,other=0;
  for(const seed of seeds){
    const item=generateItem(ix,id,seed).item;
    const input=inputFor(ix,item),p=ascii(item.prompt),a=item.answer,m=item.music;
    const check=(what,ok,info)=>{ tests.add(what);totals[what]=(totals[what]??0)+1;if(!ok)out([id,seed,what,info]) };
    const grade=(what,r,expected=true)=>{
      verdicts++;
      const g=gradeItem(ix,item,r);
      check(what,g.correct===expected,[r,g.reason]);
    };
    const verify=(what,ok,info)=>{other++;check(what,ok,info)};
    if(seed===0 && serial(item)!==serial(generateItem(ix,id,seed).item))out([id,seed,"replay"]);
    controls.add(input.kind);
    const stem=[item.prompt,m,item.score,input.kind==="composite"?input.parts.map(x=>x.prompt):input.kind==="choice"?null:input];
    stimuli.add(serial(stem));
    forms.add(serial([...stem,input]));
    const parts=a.kind==="composite"?a.parts.map(x=>x.answer):[a];
    for(const part of parts)if(part.options){
      const labels=part.options.map(o=>o.label.trim().normalize("NFC").toLowerCase());
      if(new Set(labels).size!==labels.length||new Set(part.options.map(o=>o.id)).size!==labels.length)out([id,seed,"duplicates",labels]);
    }
    if(input.kind==="choice"){
      const j=a.options.findIndex(o=>a.correctOptionIds.includes(o.id));
      positions[j]=(positions[j]??0)+1;
      let target;
      if(id==="t.g1.note-value") target=String(({crotchet:1,minim:2,semibreve:4})[p.split(" ")[6]]);
      if(id==="t.g1.note-total"){
        const n=m.measures.reduce((s,b)=>s+sum(b.events),0);
        target=String(n).replace(".5","½");
      }
      if(id.endsWith(".degree")){
        const letter=m.measures[0].events[0].pitch[0], tonic=p.match(/In ([A-G])/)[1];
        const n=(abc.indexOf(letter)-abc.indexOf(tonic)+7)%7+1;
        target=n+(["th","st","nd","rd"][n]??"th");
      }
      if(target!==undefined)for(const o of input.options)grade("choice maths",{kind:"choice",optionId:o.id},o.label===target);
    }
    if(input.kind==="time-signature"){
      const ts=input.tops.flatMap(top=>input.bottoms.map(bottom=>({kind:"time-signature",top,bottom})));
      const fits=r=>m.measures.every(b=>Math.abs(sum(b.events)-4*r.top/r.bottom)<1e-6);
      const matches=ts.filter(fits);
      verify("metre capacity",matches.length>0 && a.accepted.every(x=>matches.some(r=>r.top+"/"+r.bottom===x)),[m,a]);
      if(matches.length===1) grade("unique capacity",matches[0]);
      for(const r of ts.filter(r=>!fits(r)))grade("wrong total",r,false);
    }
    if(input.kind==="barlines"){
      const n=+input.timeSignature[0],after=[];
      let t=0;
      input.events.forEach((e,i)=>{t+=duration(e);if(t===n){t=0;if(i+1<input.events.length)after.push(i+1)}});
      grade("bar boundaries",{kind:"barlines",after,final:true});
      grade("missing double",{kind:"barlines",after,final:false},!/double/.test(p));
    }
    if(input.kind==="note-name" && m && a.relation==="same"){
      const x=readPitch(m), pitch=input.octave?x:x.slice(0,-1);
      grade("resolve signs",{kind:"pitch",pitch});
      grade("change letter",{kind:"pitch",pitch:(pitch[0]==="A"?"B":"A")+pitch.slice(1)},false);
    }
    if(id==="t.g4.enharmonic" || id==="t.g4.enharmonic-letter"){
      const ref=p.match(/same as ([A-G](?:bb|b|#|x)?)/)[1];
      const letter=p.match(/letter name ([A-G])/s)?.[1];
      for(const l of abc)for(const s of sign){
        const pitch=l+s;
        const good=(!letter||letter===l)&&ref[0]!==l&&(num(ref+"4")-num(pitch+"4"))%12===0;
        grade("enharmonic",{kind:"pitch",pitch},good);
      }
    }
    if(input.kind==="interval-name"){
      const notes=m.measures.flatMap(b=>b.events.flatMap(e=>e.notes??[e])).map(e=>e.pitch).sort((x,y)=>pos(x)-pos(y));
      const i=interval(...notes), r={kind:"interval-name",number:i.number,...(input.qualities?{quality:i.quality}:{})};
      grade("identify interval",r);
      if(r.number>8)grade("compound alias",{...r,number:r.number-7,compound:true});
      grade("wrong number",{...r,number:r.number===2?3:2},false);
    }
    if(input.kind==="staff-position" && a.kind==="interval"){
      const f=input.shown[0], dir=p.includes("below")?-1:1;
      const [,q,n]=p.match(/(?:(major|minor|augmented|diminished|perfect) )?(\d+)(?:st|nd|rd|th)/)??[];
      if(n){
        const delta=q?({major:0,minor:-1,augmented:1,diminished:[0,3,4].includes((n-1)%7)?-1:-2,perfect:0})[q]:0;
        const pitch=q?move(f,dir*(n-1),dir*(abs(n-1)+delta)):scale(f,p.includes("minor")?"A minor":"C major","harmonic","ascending")[n-1];
        grade("build interval",{kind:"staff-position",pitch});
      }
    }
    if(input.kind==="pitch-sequence" && input.purpose!=="chromatic"){
      let pitches,key;
      if(input.purpose==="scale"){
        const form=p.includes("harmonic")?"harmonic":p.includes("melodic")?"melodic":"major";
        const dir=p.includes("ascending then descending")?"ascending-descending":p.includes("descending")?"descending":"ascending";
        pitches=scale(input.given[0],p.includes("minor")?"A minor":"C major",form,dir);
      }else{
        const [l,h]=p.includes("same pitch")?[0,0]:p.includes("octave")?[7,12]:p.includes("perfect 5th")?[4,7]:p.includes("minor 3rd")?[2,3]:[1,2];
        const dir=/down|lower/.test(p)?-1:1;
        const transpose=x=>move(x,l*dir,h*dir);
        pitches=m.measures.flatMap(b=>b.events.filter(e=>e.pitch).map(e=>transpose(e.pitch)));
        if(input.keyOptions){
          const [tonic,mode]=m.key.split(" ");
          key=transpose(tonic+"4").slice(0,-1)+" "+mode;
          verify("key offered",input.keyOptions.includes(key),[p,key]);
        }
      }
      const r={kind:"pitch-sequence",pitches,...(key?{key}:{})};
      grade(input.purpose,r);
      grade("octave change",{...r,pitches:[...pitches.slice(0,-1),move(pitches.at(-1),7,12)]},false);
    }
    if(input.kind==="chord-name"){
      const notes=([m].filter(Boolean).concat(item.score?.staves.map(s=>s.music)??[])).flatMap(s=>s.measures).flatMap(b=>b.events.flatMap(e=>e.notes??(e.pitch?[e]:[]))).map(e=>e.pitch).sort((x,y)=>num(x)-num(y)).map(x=>x.slice(0,-1));
      for(const roman of input.romans){
        const chord=triad(m?.key??item.score.staves[0].music.key,roman);
        for(const inversion of input.inversions){
          const ok=chord.every(x=>notes.includes(x)) && chord["abc".indexOf(inversion)]===notes[0];
          grade("name triad",{kind:"chord-name",roman,inversion},ok);
        }
      }
    }
    if(input.kind==="progression"){
      const notes=Object.fromEntries(m.measures.flatMap(b=>b.events.filter(e=>e.label).map(e=>[e.label,e.pitch.slice(0,-1)])));
      const walk=(rest,chords)=>{
        if(rest.length){for(const r of input.romans)walk(rest.slice(1),{...chords,[rest[0]]:r});return}
        const [x,y]=Object.values(chords).slice(-2);
        const cadence=p.includes("imperfect")?x!=="V"&&y==="V":p.includes("plagal")?x==="IV"&&y==="I":x==="V"&&y==="I";
        const fits=Object.entries(chords).every(([k,v])=>triad(m.key,v).includes(notes[k]));
        grade("cadence permutations",{kind:"progression",chords},cadence && fits);
      };
      walk(input.labels,{});
    }
    if(input.kind==="composite" && id==="t.g1.melody"){
      const n=m.timeSignature[0],pitch=readPitch(m).slice(0,-1);
      const parts={beats:{kind:"choice",optionId:n},marked:{kind:"pitch",pitch},key:{kind:"key-name",key:m.key}};
      grade("three parts",{kind:"composite",parts});
      grade("one missing",{kind:"composite",parts:{beats:parts.beats,marked:parts.marked}},false);
    }
    if(["pitch-sequence","staff-position","chord-builder"].includes(input.kind)){
      // Feasibility only. Candidate comes from the key, geometry is independent.
      const sample=input.kind==="pitch-sequence"?a.accepted[0]:input.kind==="chord-builder"?a.acceptedVoicings[0]:a.acceptedPitches??a.accepted;
      const fits=x=>{
        const y=pos(x)-({treble:30,bass:18,alto:24,tenor:22})[input.clef];
        return y>=-2*input.maxLedgerLines-1&&y<=9+2*input.maxLedgerLines&&(input.doubleAccidentals||!/(x|bb)/.test(x));
      };
      verify("control range",input.kind==="staff-position"?sample.some(fits):sample.every(fits),[sample,input]);
    }
  }
  console.log([id,seeds.length,[...controls].sort().join(","),stimuli.size,forms.size,Array.from(positions,x=>x??0).join(","),[...tests].join(", "),verdicts,other].join("\t"));
}
console.error(JSON.stringify(totals));
