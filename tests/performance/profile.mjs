import {chromium} from 'playwright'
import {mkdir, writeFile, readdir, readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'

const origin = 'http://127.0.0.1:4175'
const directory = 'artifacts/performance'
await mkdir(directory,{recursive:true})
const browser = await chromium.launch()
const runs = []
const network = {offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8,connectionType:'cellular4g'}
try {
  for (let iteration=1;iteration<=3;iteration++) {
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'})
    const page=await context.newPage()
    const session=await context.newCDPSession(page)
    await session.send('Network.enable')
    await session.send('Network.setCacheDisabled',{cacheDisabled:true})
    await session.send('Network.emulateNetworkConditions',network)
    await session.send('Emulation.setCPUThrottlingRate',{rate:4})
    await page.addInitScript(()=>{
      const metrics=window.studioMetrics={lcpMs:null,lcpElement:null,cls:0,frames:[],events:[]}
      new PerformanceObserver(list=>{
        for(const e of list.getEntries()){
          metrics.lcpMs=e.startTime
          metrics.lcpElement=e.element?.tagName+' '+(e.element?.className||'')
        }
      }).observe({type:'largest-contentful-paint',buffered:true})
      let cluster=0,first=0,last=0
      new PerformanceObserver(list=>{
        for(const e of list.getEntries()){
          if(e.hadRecentInput) continue
          if(e.startTime-last>1000 || e.startTime-first>=5000){cluster=0;first=e.startTime}
          last=e.startTime;cluster+=e.value;metrics.cls=Math.max(cluster,metrics.cls)
        }
      }).observe({type:'layout-shift',buffered:true})
      new PerformanceObserver(list=>{
        for(const e of list.getEntries()) if(e.interactionId) metrics.events.push({type:e.name,duration:e.duration})
      }).observe({type:'event',buffered:true,durationThreshold:16})
      let previous
      function frame(time){
        if(previous!==undefined) metrics.frames.push(time-previous)
        previous=time
        if(time<9000) requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    })
    await page.goto(origin,{waitUntil:'load'})
    await page.waitForTimeout(6000)
    const button=page.getByRole('button',{name:'Open menu',exact:true})
    const start=await page.evaluate(()=>performance.now())
    await button.click()
    await page.getByRole('button',{name:'Close menu',exact:true}).waitFor()
    await page.waitForTimeout(180)
    const data=await page.evaluate(()=>{
      const {frames,...metrics}=window.studioMetrics
      const ordered=frames.slice().sort((a,b)=>a-b)
      const nav=performance.getEntriesByType('navigation')[0]
      return {...metrics,domContentLoadedMs:nav.domContentLoadedEventEnd,maxFrameMs:Math.max(...frames),p95FrameMs:ordered[Math.floor(ordered.length*0.95)],framesOver34ms:frames.filter(ms=>ms>34).length,frameCount:frames.length,resources:performance.getEntriesByType('resource').map(e=>({path:new URL(e.name).pathname,resource:e.initiatorType,bytes:e.transferSize,encodedBytes:e.encodedBodySize})),clock:performance.now()}
    })
    data.menuCheckIncludingHarnessMs=data.clock-start
    delete data.clock
    runs.push(data)
    await context.close()
  }
  const assets=await readdir('dist/assets',{withFileTypes:true})
  const scripts=await Promise.all(assets.filter(f=>f.isFile()&&f.name.endsWith('.js')).map(async f=>{
    const bytes=await readFile(join('dist/assets',f.name))
    return {name:f.name,bytes:bytes.length,gzipBytes:gzipSync(bytes).length,sha256:createHash('sha256').update(bytes).digest('hex')}
  }))
  const median=values=>values.toSorted((a,b)=>a-b)[Math.floor(values.length/2)]
  const report={conditions:{origin,browser:browser.version(),viewport:'390×844 DPR 1 touch mobile',cpu:'4× slowdown',network,coldCache:true,iterations:runs.length},median:{lcpMs:median(runs.map(r=>r.lcpMs)),cls:median(runs.map(r=>r.cls)),p95FrameMs:median(runs.map(r=>r.p95FrameMs)),maxInteractionEventMs:median(runs.map(r=>Math.max(0,...r.events.map(e=>e.duration))))},runs,scripts}
  await writeFile(join(directory,'mobile-production.json'),JSON.stringify(report,null,2))
  console.log(JSON.stringify(report.median))
} finally {
  await browser.close()
}

