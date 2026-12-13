import {chromium} from 'playwright'
import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const out='output/refinement/after/'
const url=process.argv[2]||'http://127.0.0.1:4277/'
const b=await chromium.launch()
const log=[]
for(const [width,height,label] of [[1440,900,'desktop'],[390,844,'mobile'],[320,640,'small'],[768,1024,'tablet'],[1024,768,'landscape'],[1366,600,'short'],[1920,1080,'wide']]){
const p=await b.newPage({viewport:{width,height},hasTouch:width<800,reducedMotion:'reduce'})
p.on('pageerror',e=>console.log('error',e))
await p.goto(url)
await p.waitForSelector('.study-0')
await p.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.querySelectorAll('.rail img'),img=>img.decode()))})
const report=await p.evaluate(()=>({
  overflow:[...document.querySelectorAll('h1,h2,h3,.stage button,.caption,.pitch,footer,.numbers,#brands li,.person p')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.innerText),
  width:innerWidth,displayFont:getComputedStyle(document.querySelector('h1')).fontFamily,offset:document.documentElement.scrollWidth-innerWidth,
  thumbs:[...document.querySelectorAll('.rail img')].filter(img=>img.complete&&img.naturalWidth>0).length
}))
const buttons=p.locator('.stage button')
const scenes=[]
for(let i=0;i<4;i++){
 const button=buttons.nth(i)
 if(i>0)await button.press('Enter')
 const el=p.locator('.study-'+i)
 await el.waitFor()
 await el.evaluate(async el=>{await Promise.all([...el.querySelectorAll('img')].map(img=>{img.loading='eager';return img.decode()}))})
 if(['desktop','mobile'].includes(label)){
 const capture=await el.screenshot({path:out+label+'-art-'+i+'.png'})
 scenes.push({input:await sharp(capture).resize(330,275,{fit:'contain',background:'#133c31'}).toBuffer(),left:330*(i%2),top:275*Math.floor(i/2)})
 }
 if(width<701){
 await button.press('Space');assert(await el.isHidden())
 }
}
if(scenes.length)await sharp({create:{width:660,height:550,channels:3,background:'#133c31'}}).composite(scenes).toFile(out+label+'-board.jpg')
if(width===390||width===1440){
const feed=p.locator('#feed')
await feed.evaluate(el=>el.scrollIntoView())
const next=feed.getByRole('button',{name:'Next work'})
const prev=feed.getByRole('button',{name:'Previous work'})
for(let i=0;i<12&&await next.isEnabled();i++){await next.click();await p.waitForTimeout(65)}
report.last=await feed.locator('.folio').innerText()
for(let i=0;i<12&&await prev.isEnabled();i++){await prev.click();await p.waitForTimeout(65)}
report.first=await feed.locator('.folio').innerText()
await p.goto(url+'enquire/');await p.waitForSelector('.demo-note');await p.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.querySelectorAll('.rail img'),img=>img.decode()))})
await p.screenshot({fullPage:true,path:out+label+'-enquiry.jpg',quality:90})
}
log.push(report);console.log(report)
fs.writeFileSync('output/refinement/extra.json',JSON.stringify(log,null,2))
await p.close()
}
await b.close()

