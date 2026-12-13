import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const before=process.argv[2]==='before'
const path='output/service-art/'
const b=await chromium.launch()
const metrics={}, files={}, errors=[]
const selectors=['.strategy','.board','.board picture','.specimen','.annotation','.palette','.social','.formats','.vertical','.square','.banner','.growth','.relay','.relay svg',...Array.from({length:6},(_,i)=>'.relay picture:nth-child('+(i+2)+')'),...Array.from({length:6},(_,i)=>'#services article:nth-of-type('+(i+1)+') .caption')]
try{
for(const [width,height] of [[1440,900],[390,844],[320,640],[700,900],[701,900],[768,1024],[1366,768],[1920,1080]]){
const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'})
p.on('pageerror',err=>errors.push(err.message))
await p.goto('http://127.0.0.1:4277/')
await p.waitForSelector('.board')
await p.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.querySelectorAll('#services img'),i=>{i.loading='eager';return i.decode()}))})
await p.waitForTimeout(100)
const data=await p.evaluate(selectors=>{
const bounds=s=>{let el=document.querySelector(s),box=el.getBoundingClientRect();return [box.left,box.top-document.querySelector('#services').getBoundingClientRect().top,box.width,box.height].map(n=>Math.round(n*10)/10)}
const images=[...document.querySelectorAll('.board img,.formats img,.relay img')].map(i=>[i.currentSrc.split('/').at(-1),i.naturalWidth,i.naturalHeight,i.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})])
return {sizes:Object.fromEntries(selectors.map(s=>[s,bounds(s)])),images,overflow:document.documentElement.scrollWidth-innerWidth}
},selectors)
metrics[width]=data.sizes
files[width]=data.images
assert.equal(data.overflow,0)
if(!before){
assert.equal(data.images.length,10)
assert.equal(new Set(data.images.map(a=>a[0])).size,10)
assert(data.images.every(([src,w,h,v])=>w>0&&h>0&&v&&src.endsWith('-small.webp')===(width<=720)))
}
if(width===1440||width===390){
for(const name of ['strategy','social','growth']){
const section=p.locator('.'+name)
await section.evaluate(el=>el.scrollIntoView({block:'center'}))
await p.waitForTimeout(100)
await section.screenshot({path:path+(before?'previous/':'')+(width===1440?'desktop':'mobile')+'-'+name+'.jpg',quality:95})
}}
await p.close()
console.log(width,'OK')
}
fs.writeFileSync(path+(before?'previous/':'')+'geometry.json',JSON.stringify(metrics,null,2))
if(!before){
const previous=JSON.parse(fs.readFileSync(path+'previous/geometry.json'))
const differences=[]
for(const [w,entries] of Object.entries(metrics)){
for(const [key,rect] of Object.entries(entries))if(rect.some((n,i)=>Math.abs(previous[w][key][i]-n)>.2))differences.push([w,key,previous[w][key],rect])}
console.log('differences',differences.slice(0,16))
fs.writeFileSync(path+'checks.json',JSON.stringify({errors,files,differences},null,2))
assert.deepEqual(errors,[])
}
}finally{await b.close()}
