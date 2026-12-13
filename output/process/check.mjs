import {chromium} from 'playwright'
import {AxeBuilder} from '@axe-core/playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='output/process/',url='http://127.0.0.1:4277/'
const browser=await chromium.launch()
const report={browser:browser.version(),screens:[],checks:[],errors:[]}
const save=()=>writeFileSync(dir+'report.json',JSON.stringify(report,null,2))
const check=message=>{console.log(message);report.checks.push(message);save()}
const content=JSON.parse(readFileSync('shared/content/process.json')).entries
const names=['discover','concept','create','launch']
const create=async(opts={})=>{
 const context=await browser.newContext({viewport:{width:1440,height:900},...opts}); const p=await context.newPage()
 p.setDefaultTimeout(90000)
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('response',r=>{if(r.url().includes('/art/process/')&&!r.ok()&&r.status()!==304)report.errors.push(r.url())})
 return p
}
const wait=async p=>{
 await p.locator('#process').waitFor()
 await p.evaluate(async()=>{await document.fonts.ready; await Promise.all([...document.querySelectorAll('#process img')].map(i=>i.decode()))})
 await p.waitForTimeout(460)
}
const top=async p=>p.locator('#process').evaluate(e=>Math.round(scrollY+e.getBoundingClientRect().top))
const shot=async(p,name,staticLayout=false)=>{
 const loc=staticLayout?p.locator('#process'):p
 await loc.screenshot({path:dir+name+'.jpg',quality:92,...(staticLayout?{style:'.contact-dock{visibility:hidden}'}:{})})
 report.screens.push(name)
}
const active=async(p,n)=>{
 await p.waitForFunction(id=>{
 const btn=document.querySelector('#process [aria-current]')
 const frames=[...document.querySelectorAll('.process-shot')].filter(s=>getComputedStyle(s).visibility==='visible')
 return frames.length===1&&frames[0].id===id&&btn?.getAttribute('aria-controls')===id
 },'shot-'+names[n],{timeout:12000})
 assert.equal(await p.locator('#process output').textContent(),'0'+(n+1))
}
const validate=async(p,mode)=>{
 const data=await p.evaluate(()=>{const proc=document.querySelector('#process')
 const box=e=>{const {x,y,width,height}=e.getBoundingClientRect();return [x,y,width,height].map(Math.round)}
 return {width:innerWidth,height:innerHeight,spacers:proc.querySelectorAll('.pin-spacer').length,buttons:[...proc.querySelectorAll('button')].filter(e=>e.offsetWidth).length,
 overflow:document.documentElement.scrollWidth-innerWidth,source:[...proc.querySelectorAll('img')].map(i=>[i.currentSrc,i.naturalWidth]),heading:proc.querySelector('h2').textContent,steps:[...proc.querySelectorAll('li')].map(e=>[e.querySelector('h3').textContent.slice(2),e.querySelector('p').textContent]),
 shots:[...proc.querySelectorAll('img')].map(box),caption:box(proc.querySelector('.process-caption')),dock:box(document.querySelector('.whatsapp')),last:box(proc.querySelector('li:last-child p')),page:box(proc),visible:[...proc.querySelectorAll('.process-shot')].filter(e=>getComputedStyle(e).visibility==='visible').length}})
 console.log(mode,data.width,data.height,data.spacers,data.visible,data.page)
 assert.equal(data.overflow,0)
 assert.equal(data.spacers,mode==='pin'?1:0)
 assert.equal(data.buttons,mode==='pin'?4:0)
 assert.equal(data.heading,'From brief to breakthrough.')
 assert.deepEqual(data.steps,content.map(e=>[e.name,e.description]))
 assert(data.source.every(([s,w],i)=>s.includes('/'+names[i]+'-')&&w>0))
 const [a,b,c,d]=data.shots
 assert(data.shots.every(box=>box[2]===a[2]&&box[3]===a[3]&&Math.abs(box[2]/box[3]-1.5)<.02))
 if(mode==='pin'){
  assert.equal(data.page[3],3*data.height)
  assert(data.caption[1]+data.caption[3]<data.dock[1])
  assert(data.last[1]+data.last[3]<data.height)
 }else{
  assert.equal(data.visible,4)
  if(mode==='grid')assert(a[0]===c[0]&&a[1]===b[1]&&c[1]===d[1]&&b[0]>a[0]&&c[1]>a[1])
  if(mode==='stack')assert(a[1]<b[1]&&b[1]<c[1]&&c[1]<d[1]&&a[0]===b[0])
 }
 return data
}
try{
 const p=await create()
 await p.goto(url+'#process');await wait(p)
 assert(Math.abs((await top(p))-await p.evaluate(()=>scrollY))<3)
 await validate(p,'pin')
 await active(p,0)
 check('Fresh direct #process entry')
 await shot(p,'01-discover')
 const origin=await top(p)
 for (let i=1;i<4;i++){
 const button=p.locator('#process button').nth(i)
 if(i===2)await button.press('Enter')
 else await button.click()
 await active(p,i)
 assert(Math.abs(await p.evaluate(()=>scrollY)-origin-(i+.5)*450)<3)
 await p.mouse.move(700,400);await p.waitForTimeout(220);await shot(p,'0'+(i+1)+'-'+names[i])
 }
 check('Click and Enter controls move the real document and select matching frames')
 const axe=await new AxeBuilder({page:p}).include('#process').analyze()
 report.axe=axe.violations.map(v=>[v.id,v.nodes.map(e=>e.target)])
 assert.deepEqual(report.axe,[])
 check('Axe desktop showcase')
 await p.mouse.move(700,300)
 await p.mouse.wheel(0,900)
 await p.waitForFunction(()=>document.querySelector('#enquire').getBoundingClientRect().top<innerHeight-300)
 await p.mouse.wheel(0,-2230);await active(p,0)
 await p.mouse.wheel(0,1320);await active(p,3)
 await p.mouse.wheel(0,-1700)
 await p.waitForFunction(()=>document.querySelector('#process').getBoundingClientRect().top>100)
 check('Fast forward, release to CTA, reverse and exit above')
 await p.locator('.mast a[href="#process"]').click()
 await active(p,0)
 await p.waitForTimeout(200)
 assert(Math.abs((await top(p))-await p.evaluate(()=>scrollY))<3)
 check('Navigation link re-enters at Discover')
 for(const [width,height,mode,label] of [[1024,700,'pin','compact'],[1366,600,'grid','short'],[768,1024,'grid','tablet'],[1023,800,'grid'],[767,852,'stack'],[320,640,'stack'],[1440,900,'pin'],[1400,700,'pin'],[390,844,'stack','mobile'],[1366,768,'pin']]){
 await p.setViewportSize({width,height});await p.waitForTimeout(550)
 await p.locator('#process').evaluate(e=>e.scrollIntoView());await wait(p)
 await validate(p,mode)
 if(label) await shot(p,label,mode!=='pin')
 if(mode==='pin'){await p.locator('#process button').nth(2).click();await active(p,2)}
 }
 check('Resize through narrow desktop, short, tablet, phone and desktop with one or zero spacers')
 await p.emulateMedia({reducedMotion:'reduce'});await p.waitForTimeout(500)
 await p.locator('#process').evaluate(e=>e.scrollIntoView());await wait(p);await validate(p,'grid')
 await shot(p,'reduced',true)
 await p.emulateMedia({reducedMotion:'no-preference'});await p.waitForTimeout(500)
 await p.locator('#process').evaluate(e=>e.scrollIntoView());await wait(p);await validate(p,'pin')
 check('Live reduced motion changes revert and restore pinning')
 await p.close()
 const m=await create({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 await m.goto(url+'#process');await wait(m);const info=await validate(m,'stack')
 const cdp=await m.context().newCDPSession(m)
 const before=await m.evaluate(()=>scrollY)
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:150,y:700}]})
 for(let y=660;y>150;y-=45){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:150,y}]});await m.waitForTimeout(32)}
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await m.waitForTimeout(300)
 assert(await m.evaluate(()=>scrollY)>before+200)
 assert.equal(Math.round((await m.locator('.whatsapp').boundingBox()).y),info.dock[1])
 check('Touch scroll advances naturally and WhatsApp stays fixed')
 await m.close()
 const delayed=await create()
 let release
 const block=new Promise(resolve=>{release=resolve})
 await delayed.route('**/art/process/concept-*.webp',async route=>{await block;await route.continue()})
 await delayed.goto(url+'#process',{waitUntil:'domcontentloaded'})
 await delayed.waitForSelector('#process[data-showcase]')
 await delayed.locator('#shot-discover img').evaluate(i=>i.decode())
 await delayed.waitForTimeout(650)
 await delayed.locator('#process button').nth(1).click()
 await delayed.waitForTimeout(400);await active(delayed,0)
 release();await active(delayed,1)
 check('Delayed Concept response holds Discover until the incoming image loads')
 await delayed.close()
 assert.deepEqual(report.errors,[])
 check('All checks passed')
}finally{save();await browser.close()}
