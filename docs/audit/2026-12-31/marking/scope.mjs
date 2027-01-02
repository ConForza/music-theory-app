// node --import tsx docs/audit/2026-12-31/marking/scope.mjs
import {createApp,loadCourse,openDb} from '@mtp/api'
import {generateItem,hashString} from '@mtp/engine'
const course=loadCourse(), db=openDb(':memory:'),app=createApp({db,course})
const r=await app.fetch(new Request('http://localhost/api/auth/guest',{method:'POST',headers:{'content-type':'application/json'},body:'{}'}))
const user=(await r.json()).user.id
for(const [grade,id] of [[2,'t.g2.melodic-preview'],[3,'t.g3.upbeat-facts'],[5,'t.g5.rewrite-metre']]){
 const {item}=generateItem(course.ix,id,0)
 console.log(id,item.prompt,item.answer.kind,item.hints[0])
 const sections=app.prep.blueprint(grade).sections.filter(s=>s.templateIds.includes(id))
 console.log('candidate sections',sections.map(s=>s.id))
 for(const section of sections){
   const seed=Array.from({length:300},(_,i)=>i).find(i=>section.templateIds[(hashString([i,section.id].join('|'))>>>0)%2**31%section.templateIds.length]===id)
   console.log("First preference seed",seed)
   const paper=app.prep.planExam(user,grade,seed)
   const pick=paper.find(x=>x.templateId===id)
   if(pick){
     console.log('selected',seed,pick.seed,pick.outcomeId,pick.conceptIds)
     const live=app.prep.startExam(user,grade,{mode:'practice',seed})
     const it=live.items.find(x=>x.item.id===pick.itemId)?.item
     console.log('confirmed in student attempt',it?.prompt,it?.input?.parts?.map(s=>s.prompt),it?.music?.timeSignature,it?.music?.textAlternative)
     break
   }
 }
}
db.close()
