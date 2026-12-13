import {chromium} from 'playwright'
const b=await chromium.launch()
const p=await b.newPage({viewport:{width:1366,height:768}})
p.on('pageerror',error=>console.error(error.stack))
p.on('console',m=>{if(m.type()==='warning')console.warn(m.text())})
await p.goto('http://127.0.0.1:4177/#process')
await p.waitForTimeout(1200)
for(const mode of ['reduce','no-preference','reduce','no-preference']){
 await p.emulateMedia({reducedMotion:mode})
 await p.waitForTimeout(800)
 console.log(mode,await p.evaluate(()=>[scrollY,document.querySelectorAll('.pin-spacer').length,document.querySelector('#process').getBoundingClientRect().top]))
 await p.locator('#process').evaluate(e=>e.scrollIntoView())
}
await b.close()
