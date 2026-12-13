import {chromium} from 'playwright'
import sharp from 'sharp'
const b=await chromium.launch()
try{
const p=await b.newPage()
p.on('pageerror',console.error)
p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log(m.text())})
await p.goto('http://127.0.0.1:4177/#process')
for(const [width,height] of [[1440,900],[1024,700],[1366,768],[768,1024],[390,844],[1440,900],[1400,700]]){
await p.setViewportSize({width,height})
await p.locator('#process').waitFor()
await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('#process img')].map(i=>i.decode()))})
await p.waitForTimeout(650)
await p.locator('#process').evaluate(el=>el.scrollIntoView())
await p.waitForTimeout(200)
console.log(width,await p.evaluate(()=>{const rect=s=>{const {x,y,width,height}=document.querySelector(s).getBoundingClientRect();return [x,y,width,height].map(Math.round)};return {spacers:document.querySelectorAll('.pin-spacer').length,current:document.querySelector('#process [aria-current]')?.getAttribute('aria-controls'),head:rect('#process header'),image:rect('.process-shot'),caption:rect('.process-caption'),last:rect('#process li:last-child p'),overflow:document.documentElement.scrollWidth-innerWidth}}))
const pinned=await p.locator('#process[data-showcase]').count()
const capture=pinned?await p.screenshot():await p.locator('#process').screenshot()
await sharp(capture).resize({width:Math.min(980,width)}).jpeg({quality:88}).toFile('output/process/first-'+width+'.jpg')
}
}finally{await b.close()}
