import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const out='output/process/'
const browser=await chromium.launch()
const size={width:1366,height:768}
const context=await browser.newContext({viewport:size,recordVideo:{dir:out,size}})
const p=await context.newPage(),log=[]
p.setDefaultTimeout(90000)
try{
await p.goto('http://127.0.0.1:4277/#process')
await p.waitForSelector('#process[data-showcase]')
await p.evaluate(async()=>{await document.fonts.ready; await Promise.all([...document.querySelectorAll('#process img')].map(i=>i.decode()))})
await p.waitForTimeout(500)
await p.mouse.move(995,423)
const start=await p.evaluate(()=>{const y=Math.round(document.querySelector('#process').getBoundingClientRect().top+scrollY);scrollTo(0,y-240);return y})
await p.waitForTimeout(500)
const startTime=await p.evaluate(()=>performance.now())
const sample=async()=>{
const result=await p.evaluate(()=>({ms:performance.now(),y:scrollY,page:document.querySelector('.process-page').getBoundingClientRect().top,step:document.querySelector('#process [aria-current]')?.getAttribute('aria-controls'),count:document.querySelector('#process output').textContent,photos:[...document.querySelectorAll('.process-shot')].filter(el=>getComputedStyle(el).visibility==='visible').map(el=>el.id),dock:document.querySelector('.whatsapp').getBoundingClientRect().y}))
result.delta=result.y-start
log.push(result)
console.log(result.delta,result.step,result.page)
}
await sample()
for(const direction of [1,-1]){
for(let i=1;i<=84;i++){
await p.mouse.wheel(0,direction*24)
await p.waitForTimeout(48)
if(i%8===0||i===84)await sample()
if([18,34,50,66].includes(direction===1?i:84-i))await p.waitForTimeout(720)
}
await p.waitForTimeout(700)
}
await sample()
writeFileSync(out+'campaign-wheel.json',JSON.stringify({start,startTime,log},null,2))
const v=p.video()
await context.close()
await v.saveAs(out+'campaign.webm')
await v.delete()
console.log('recording complete')
assert.equal(new Set(log.map(l=>l.dock)).size,1)
assert(log.every(l=>l.photos.includes(l.step)))
assert(log.some(l=>l.delta>1600&&l.page<0))
assert.equal(log.at(-1).delta,-240)
}finally{await browser.close()}

