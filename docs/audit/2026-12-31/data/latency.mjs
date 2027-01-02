// Reproduce T03 on the same Node thread as a local, in-memory app. No network or live accounts.
import {createApp,loadCourse,openDb} from '@mtp/api'
const app=createApp({db:openDb(':memory:'),course:loadCourse()})
const start=performance.now()
console.log('warmed',app.engagement.review.warmPools(),Math.round(performance.now()-start),'ms')
const guest=async()=>{
  const res=await app.fetch(new Request('http://localhost/api/auth/guest',{method:'POST',headers:{'content-type':'application/json'},body:'{}'}))
  if(!res.ok)throw Error(String(res.status))
  return (await res.json()).user.id
}
for(const [grade,seed] of [[0,0],[1,11],[5,11],[5,23],[5,37]]) {
  const id=await guest()
  const t=performance.now()
  const tick=new Promise(resolve=>setTimeout(()=>resolve(performance.now()-t),0))
  const paper=grade?app.prep.startExam(id,grade,{mode:'practice',seed}):null
  console.log({grade,seed,items:paper?.items.length||0,startMs:Math.round(performance.now()-t),timerMs:Math.round(await tick)})
}
app.db.close()
