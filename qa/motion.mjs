import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch()
const out='output/playwright/'
const base=process.argv[2]||'http://127.0.0.1:4277/'
const result=[]
for(const [width,height] of [[1440,900],[390,844]]){
const p=await browser.newPage({viewport:{width,height}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(['warning','error'].includes(m.type())) errors.push(m.text())})
await p.goto(base,{waitUntil:'domcontentloaded'})
await p.waitForSelector('.hero')
const take=async name=>p.screenshot({path:out+width+'-'+name+'.jpg',quality:90})
await take('opening')
await p.waitForTimeout(1100)
await take('settled')
await p.mouse.wheel(0,520)
await p.waitForTimeout(450)
const wheel=await p.evaluate(()=>scrollY)
assert(wheel>0)
const art=await p.locator('#services article').all()
for (const i of [0,1,2,3,4,5]){
 await art[i].evaluate(el=>el.scrollIntoView({block:'center'}))
 if(i===1||i===4){await p.waitForTimeout(180);await take('in-progress-'+i)}
}
await p.waitForTimeout(1700)
await take('growth')
await p.locator('#feed').evaluate(el=>el.scrollIntoView())
const loaded=await p.locator('.rail img').evaluateAll(images=>images.every(img=>img.complete&&img.naturalWidth))
await p.setViewportSize({width:width===390?768:720,height})
await p.setViewportSize({width,height})
await p.evaluate(()=>window.scrollTo(0,0))
await p.waitForTimeout(550)
await take('return')
await p.emulateMedia({reducedMotion:'reduce'})
await p.waitForTimeout(250)
const transforms=await p.evaluate(()=>document.querySelectorAll('#services [style*="transform:"],.hero [style*="transform:"]').length)
await p.emulateMedia({reducedMotion:'no-preference'})
await p.waitForTimeout(1000)
await p.locator('.hero .actions a').first().click()
await p.waitForSelector('#project-enquiry')
const dock=await p.locator('.contact-dock').boundingBox()
const fields=[]
for(const id of ['name','brand','phone','email','instagram','industry']){
const input=p.locator('#'+id)
await input.focus();await p.waitForTimeout(45)
const box=await input.boundingBox()
fields.push([id,box.y+box.height<=dock.y || box.x+box.width<dock.x])
}
result.push({width,errors,wheel,loaded,transforms,fields})
await p.close()
}
fs.writeFileSync(out+'motion.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result))
await browser.close()
