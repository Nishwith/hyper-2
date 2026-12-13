import {chromium} from 'playwright'
import fs from 'node:fs'
import sharp from 'sharp'
const b=await chromium.launch()
const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
await p.goto('http://127.0.0.1:4177')
await p.waitForSelector('.hero')
const all=[]
for (const font of ['bricolage-grotesque','syne','space-grotesk']){
const data=fs.readFileSync('output/refinement/specimen/'+font+'/files/'+font+'-latin-'+(font.startsWith('bric')?'standard':'wght')+'-normal.woff2').toString('base64')
await p.addStyleTag({content:'@font-face{font-family:'+font+';src:url(data:font/woff2;base64,'+data+');font-weight:200 800}.hero h1{font-family:'+font+';font-size:7.3vw;letter-spacing:-.06em;line-height:.91; font-weight:800;font-variation-settings:"wdth" 90,"opsz" 80}.hero h1 em{font:inherit;letter-spacing:inherit}.hero h1>span:first-child{font-weight:600;font-size:.87em}.hero h1>span:nth-child(2){font-size:1.18em}.hero h1>span:last-child{font-size:1.06em}.hero .mark{inset:21% -9% 6% -5%}.position{font-family:Inter}.hero h1 > span{white-space:nowrap}'})
await p.evaluate(async font=>{document.querySelector('.position').textContent=font; await document.fonts.load('800 100px '+font);await document.fonts.ready},font)
const image=await p.screenshot()
const input=await sharp(image).extract({left:0,top:150,width:1440,height:480}).resize(840).png().toBuffer()
all.push({input,left:0,top:280*all.length})
}
await sharp({create:{width:840,height:840,channels:3,background:'white'}}).composite(all).toFile('output/refinement/specimens.png')
await b.close()
