import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch()
const out='output/playwright/'
const base='http://127.0.0.1:4277/'
const log=[]
for(const width of [390,1440]){
 const page=await browser.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390,reducedMotion:'reduce'})
 await page.goto(base+'enquire/')
 await page.waitForSelector('.demo-note')
 await page.evaluate(()=>document.fonts.ready)
 const label=width===390?'mobile':'desktop'
 await page.screenshot({path:out+label+'-enquire.jpg',quality:91,fullPage:true})
 const dock=await page.locator('.whatsapp').boundingBox()
 for(const input of await page.locator('.field input,.field select').all()){
 await input.focus()
 const box=await input.boundingBox()
 assert(box.y+box.height<=dock.y||box.x+box.width<dock.x)
 }
 await page.goto(base+'#feed')
 await page.waitForFunction(()=>Math.abs(document.querySelector('#feed')?.getBoundingClientRect().top)<2)
 const hash=await page.evaluate(()=>location.hash)
 if(width===1440){
 await page.setViewportSize({width:720,height:450}); await page.waitForTimeout(300)
 const result=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth])
 assert(result[0]<=result[1]);log.push({browserZoomEquivalent:'1440 at 200% reflow',result})
 }
 log.push({width,hash,focusClear:true})
 await page.close()
}
fs.writeFileSync(out+'final.json',JSON.stringify(log,null,2))
console.log(log)
await browser.close()

