import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const before=process.argv.includes('--before')
const dir='output/story-crop/'
const browser=await chromium.launch()
const result={}
try{
for (const [label,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844],['narrow',320,640],['edge',700,900],['compact',701,900],['landscape',1024,768]]) {
const page=await browser.newPage({viewport:{width,height}, reducedMotion:'reduce'})
page.on('pageerror',e=>console.error(e))
await page.goto('http://127.0.0.1:4277/#brand-storytelling')
const section=page.locator('#brand-storytelling')
await section.waitFor()
await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('.story img')].map(i=>i.decode()))})
await section.evaluate(el=>el.scrollIntoView({block:'center'}))
await page.waitForTimeout(160)
const info=await section.evaluate(el=>{
 const rect=el.getBoundingClientRect()
 const boxes=['.potter','.hands picture','.hands figcaption','.caption'].map(s=>{const b=el.querySelector(s).getBoundingClientRect();return [b.x,b.y-rect.y,b.width,b.height].map(n=>Math.round(n*10)/10)})
 return {boxes,height:rect.height,rotate:getComputedStyle(el.querySelector('.hands')).rotate,caption:el.querySelector('figcaption').textContent,overflow:document.documentElement.scrollWidth-innerWidth,imgs:[...el.querySelectorAll('img')].map(i=>[i.currentSrc.split('/').at(-1),i.naturalWidth,i.naturalHeight,getComputedStyle(i).objectFit])}
})
assert.equal(info.overflow,0)
assert.equal(info.rotate,'4deg')
assert.equal(info.caption,'In her hands')
const {imgs,...geo}=info
if(!before){
 const prev=JSON.parse(fs.readFileSync(dir+'before.json'))[label]
 assert.deepEqual(geo,prev.geo)
 assert(imgs.every(([name,w,h,fit],i)=>name.startsWith(i?'clay-hands':'clay-portrait')&&fit==='cover'&&w/h===.75))
}
result[label]={geo,imgs}
if(['desktop','tablet','mobile'].includes(label))await section.screenshot({path:dir+(before?'before-':'')+label+'.png'})
await page.close()
console.log(label,'OK')
}
fs.writeFileSync(dir+(before?'before':'after')+'.json',JSON.stringify(result,null,2))
}finally{await browser.close()}
