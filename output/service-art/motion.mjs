import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch()
const out='output/service-art/'
const results=[]
try{
for(const [width,height] of [[1440,900],[390,844]]){
const p=await b.newPage({viewport:{width,height},reducedMotion:'no-preference'})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('response',r=>{if(r.url().includes('/art/')&&!r.ok()&&r.status()!==304)errors.push(r.url())})
let resume
const gate=new Promise(r=>resume=r)
await p.route(/\/art\/(identity|sound-|reach-).*webp/,async route=>{await gate;await route.continue()})
await p.goto('http://127.0.0.1:4277/',{waitUntil:'domcontentloaded'})
await p.locator('.strategy').waitFor()
await p.evaluate(async()=>{await document.fonts.ready;window.shifts=[];new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.sources.some(s=>s.node?.closest?.('#services')))window.shifts.push(e.value)}).observe({type:'layout-shift'})})
const measure=()=>p.evaluate(()=>Array.from(document.querySelectorAll('#services article,.board,.board picture,.formats,.formats>div,.relay,.relay picture'),el=>[el.offsetTop,el.offsetWidth,el.offsetHeight]))
const delayed=await measure()
resume()
await p.evaluate(async()=>await Promise.all([...document.querySelectorAll('.board img,.formats img,.relay img')].map(i=>{i.loading='eager';return i.decode()})))
assert.deepEqual(await measure(),delayed)
const scenarios=[]
for(const [selector,target] of [['.board','.board picture'],['.formats','.square'],['.relay','.relay picture:last-child']]){
 const motion=await p.evaluate(async([selector,target])=>{
  const group=document.querySelector(selector)
  const el=document.querySelector(target)
  const start=performance.now()
  const samples=new Set()
  let blank=0,overflow=0
  const imgs=Array.from(group.querySelectorAll('img'))
  const sample=()=>{
   samples.add(getComputedStyle(el).transform)
   if(imgs.some(i=>!(i.complete&&i.naturalWidth&&i.getBoundingClientRect().height>0&&i.checkVisibility({opacityProperty:true,visibilityProperty:true}))))blank++
   overflow=Math.max(overflow,document.documentElement.scrollWidth-innerWidth)
  }
  sample()
  scrollBy({top:group.getBoundingClientRect().top - innerHeight*.55,behavior:'instant'})
  await new Promise(resolve=>requestAnimationFrame(function run(){sample();if(performance.now()-start<1650)requestAnimationFrame(run);else resolve()}))
  return {selector,states:samples.size,blank,overflow,end:getComputedStyle(el).transform,images:imgs.length}
 },[selector,target])
 console.log(width,motion)
 scenarios.push(motion)
}
const shifts=await p.evaluate(()=>window.shifts)
results.push({width,scenarios,errors,shifts})
fs.writeFileSync(out+'motion.json',JSON.stringify(results,null,2))
await p.close()
}
for(const r of results){
assert.deepEqual(r.errors,[])
assert.equal(r.shifts.length,0)
assert(r.scenarios.every(s=>s.states>1&&s.blank===0&&s.overflow===0&&s.end==='none'))
}
}finally{await b.close()}


