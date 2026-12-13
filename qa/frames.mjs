import {chromium} from 'playwright'
import fs from 'node:fs'
const b=await chromium.launch(),results=[]
for(const test of ['control','reduced','animated']){
 const p=await b.newPage({viewport:{width:1366,height:768},reducedMotion:test==='reduced'?'reduce':'no-preference'})
 if(test==='control')await p.setContent('<div style="height:12000px;background:repeating-linear-gradient(to bottom, #ffe 0px, #eee 200px)">Control</div>')
 else await p.goto('http://127.0.0.1:4277/')
 await p.waitForTimeout(1200)
 const result=await p.evaluate(async()=>{
 const frames=[],longTasks=[],gaps=[]
 let last=performance.now(),start=last
 new PerformanceObserver(l=>l.getEntries().forEach(e=>longTasks.push({t:e.startTime-start,duration:e.duration}))).observe({type:'longtask'})
 await new Promise(resolve=>requestAnimationFrame(function run(t){
 let dt=t-last; last=t
 if(dt>0)frames.push(dt)
 if(dt>55)gaps.push({t:t-start,dt,y:scrollY})
 const elapsed=t-start
 scrollTo(0,Math.min(1,elapsed/12000)*(document.documentElement.scrollHeight-innerHeight))
 if(elapsed<12000)requestAnimationFrame(run);else resolve()
 }))
 await new Promise(r=>setTimeout(r,100))
 return {count:frames.length,p95:frames.sort((a,b)=>a-b)[Math.floor(frames.length*.95)],gaps,longTasks}
 })
 results.push({test,...result});console.log(test,result)
 fs.writeFileSync('output/playwright/frames.json',JSON.stringify(results,null,2))
 await p.close()
}
await b.close()
