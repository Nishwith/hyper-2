import {chromium} from 'playwright'
import sharp from 'sharp'
import fs from 'node:fs'
const mode=process.argv[2]||'after'
const root='output/refinement/'+mode+'/'
const b=await chromium.launch()
const parts={hero:'#top > .mast',drops:'#feed',impact:'.numbers',brands:'#brands',founders:'#founders',process:'#process',closing:'#enquire',footer:'footer'}
for(const [width,height,device] of [[1440,900,'desktop'],[390,844,'mobile'],[768,1024,'tablet']]){
const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce',isMobile:width<800})
p.on('pageerror',console.error)
await p.goto(process.argv[3]||'http://127.0.0.1:4177/')
await p.waitForSelector('#feed')
await p.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images,img=>{img.loading='eager';return img.decode()}))})
const shot=await p.screenshot({fullPage:true,quality:93,type:'jpeg',path:root+device+'-home.jpg'})
const sizes=await p.evaluate(parts=>Object.fromEntries(Object.entries(parts).map(([name,s])=>{const el=document.querySelector(s),r=el.getBoundingClientRect();return [name,{top:Math.round(r.top),height:Math.round(name==='hero'?innerHeight:r.height)}]})),parts)
const source=sharp(shot),dimensions=await source.metadata()
for (const [part,{top,height:h}] of Object.entries(sizes)){
 const crop=source.clone().extract({top,left:0,width,height:Math.min(h,dimensions.height-top)})
 await crop.clone().jpeg({quality:94}).toFile(root+device+'-'+part+'.jpg')
}
await source.clone().resize(width>1000?460:240).toFile(root+device+'-small.jpg')
console.log(device,sizes)
await p.close()
}
await b.close()
