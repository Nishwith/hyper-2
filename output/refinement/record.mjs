import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const root = 'output/refinement/'
mkdirSync(root, { recursive: true })
const browser = await chromium.launch()
for (const [width, height, name] of [
  [1366, 768, 'desktop'],
  [390, 844, 'mobile'],
]) {
  const viewport = { width, height }
  const context = await browser.newContext({
    viewport,
    isMobile: width < 700,
    hasTouch: width < 700,
    recordVideo: { dir: root, size: viewport },
  })
  const p = await context.newPage()
  const errors = []
  p.on('pageerror', (err) => errors.push(err.message))
  await p.goto('http://127.0.0.1:4277/', { waitUntil: 'domcontentloaded' })
  await p.waitForSelector('.hero')
  await p.waitForTimeout(2000)
  await p.evaluate(async () => {
    // Input for the recording only. No wheel listeners in the site.
    const travel=async y=>{
     const from=scrollY, duration=Math.abs(y-from)/(innerWidth>800?.41:.35)
     let elapsed=0,last=performance.now()
     await new Promise(resolve=>requestAnimationFrame(function next(now){
       elapsed+=Math.min(45,Math.max(0,now-last));last=now
       const t=Math.min(1,elapsed/Math.max(1,duration))
       const distance=t<.05?10*t*t:t>.95?.95-10*(1-t)**2:t-.025
       scrollTo(0,from+(y-from)*distance/.95)
       if(t<1) requestAnimationFrame(next);else resolve()
     }))
    }
    const wait=ms=>new Promise(r=>setTimeout(r,ms))
    const top=selector=>scrollY+document.querySelector(selector).getBoundingClientRect().top
    await travel(top('#feed'));await wait(500)
    document.querySelector('[aria-label="Next work"]').click()
    await wait(1100)
    if(innerWidth>800){
     await travel(top('#process ol')-innerHeight*.16)
     await wait(1000)
     for(const button of Array.from(document.querySelectorAll('.stage button')).slice(1)){
       button.click();await wait(1050)
     }
    }else{
     await travel(top('#process'))
     for(const button of Array.from(document.querySelectorAll('.stage button')).slice(1)){
       await travel(scrollY+button.getBoundingClientRect().top-150)
       button.click();await wait(800)
     }
    }
    await travel(document.documentElement.scrollHeight-innerHeight)
  })
  await p.waitForTimeout(1500)
  const v = p.video()
  await context.close()
  await v.saveAs(root + name + '-scroll.webm')
  await v.delete()
  console.log(name, errors)
}
await browser.close()



