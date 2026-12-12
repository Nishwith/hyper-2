import { chromium } from 'playwright'
import { mkdir, readFile } from 'node:fs/promises'

const assets = 'public/assets/'
const embed = async (path, mime) => 'data:' + mime + ';base64,' + (await readFile(assets + path)).toString('base64')
const [lens, logo, face] = await Promise.all([
  embed('cinematic/objective.webp', 'image/webp'),
  embed('branding/hxm-mark.svg', 'image/svg+xml'),
  embed('founders/akhil-shaik.jpg', 'image/jpeg'),
])
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1500, height: 1100 } })
const base = `*{box-sizing:border-box}body{margin:0;font:18px Arial, sans-serif;color:#edeae3;background:#101014;padding:48px}header{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #65656d;padding-bottom:22px}h1,p,figure,h2{margin:0}h1{font:500 42px/1 Arial;letter-spacing:-2px}header small,figcaption,b,.tag{font:13px/1.3 Consolas,monospace;text-transform:uppercase;letter-spacing:2px}.tile{position:relative;overflow:hidden}.tile>img{width:100%;height:100%;object-fit:cover}.tile b,.tag{position:absolute;left:20px;bottom:18px}figcaption{padding:14px 0;line-height:1.6;letter-spacing:.4px}.head{font:600 clamp(20px,3vw,60px)/.95 Arial;letter-spacing:-.065em}.head i{font-family:Georgia,serif;font-weight:400}.head i em{color:#b8adff}footer{border-top:1px solid #53535a;display:flex;justify-content:space-between;margin-top:26px;padding-top:16px;font:13px Consolas,monospace}`
async function saveBoard(file, css, body) {
  await page.setContent('<!doctype html><meta charset="utf-8"><style>'+base+css+'</style>'+body)
  await page.evaluate(() => Promise.all([...document.images].map(img=>img.decode())))
  await mkdir(file.slice(0,file.lastIndexOf('/')), {recursive: true})
  const board = page.locator('body')
  await board.screenshot({ path:file, animations:'disabled' })
}
try {
  await saveBoard('artifacts/moodboards/directed-by-hxm.png', `
    main{display:grid;grid-template-columns:2fr 1fr;gap:16px;margin-top:24px}
    .key{height:485px;background-image:url(${lens});background-size:cover;background-position:center}
    .key .head{position:absolute;left:36px;bottom:45px;font-size:89px}
    .swatches{display:flex;height:82px}.swatches span{flex:1;padding:10px;display:flex;align-items:flex-end;font:13px Consolas,monospace}
    .portrait{height:300px}.portrait>img{object-position:center 30%}
    .crop{height:300px;background:url(${lens}) 86% 50% / 190% auto}
    .bottom{display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;grid-column:1/3}
    .index{padding:24px;background:#e8e6df;color:#17171a}.index span{display:block;font-size:30px;letter-spacing:-1.6px;border-top:1px solid #999;padding:10px 0}
    aside{padding:22px;background:#222228;display:flex;flex-direction:column;justify-content:space-between}
    aside h2{font:italic 56px/.94 Georgia;letter-spacing:-3px}aside>img{width:76px;}
    `,`<header><h1>Directed by HXM</h1><small>Cinematic Studio / Visual direction</small></header>
    <main><figure><div class="key tile"><p class="head">We make<br>brands <i>impossible</i><br>to ignore.</p></div></figure>
    <aside><img src="${logo}" alt=""><h2>Light,<br>glass,<br>direction.</h2><div><p class="tag" style="position:static;margin-bottom:16px">Surface / pigment</p><div class="swatches"><span style="background:#0c0d10">01</span><span style="background:#26282f">02</span><span style="background:#3949e7">03</span><span style="background:#a99af4;color:#151319">04</span><span style="background:#edebe5;color:#151319">05</span></div></div></aside>
    <div class="bottom"><figure><div class="tile crop"></div><figcaption>01 / Machined rings · optical detail</figcaption></figure>
    <figure><div class="tile portrait"><img src="${face}"></div><figcaption>02 / Documentary portrait · Akhil Shaik</figcaption></figure>
    <figure><div class="tile index" style="height:300px"><small>CAPABILITIES</small><div style="margin-top:35px"><span>Brand Strategy</span><span>Creative Production</span><span>Brand Storytelling</span></div></div><figcaption>03 / Services · paper index</figcaption></figure></div></main>
    <footer><span>Original optical illustration · approved HXM mark and founder photograph</span><span>Internal art direction · 11 December 2026</span></footer>`)
  const storyboard = [
    ['0.00 s','Mark on black','logo','HXM mark holds in the centre.'],
    ['0.50 s','Aperture opens','slot','A thin opening exposes the coating.'],
    ['1.00 s','First exposure','frame','The same glass resolves behind the mark.'],
    ['1.40 s','Title enters','line','The headline rises inside its mask.'],
    ['1.80 s','Frame settles','title','Type, light and frame align.'],
    ['2.10 s','Visitor takes control','lock','Actions and sequence controls are visible.'],
  ]
  await saveBoard('artifacts/storyboards/opening-contact-sheet.png', `
    main{display:grid;grid-template-columns:repeat(3,1fr);gap:28px 18px;margin-top:28px}
    .shot{height:258px;position:relative;background:#090a0d;overflow:hidden}
    .scene{position:absolute;inset:0;background:url(${lens}) center/cover}
    .logo .scene{display:none}.slot .scene{clip-path:ellipse(17% 8% at center)}
    .frame .scene{clip-path:ellipse(44% 36% at center)}.mark{position:absolute;left:50%;top:50%;width:43px;transform:translate(-50%,-50%)}
    .line .head,.title .head,.lock .head{position:absolute;bottom:44px;left:18px;font-size:39px}
    .line .head{clip-path:inset(0 0 50% 0);transform:translateY(10px)}
    .nav{position:absolute;top:12px;left:14px;width:22px}.actions{position:absolute;bottom:16px;left:18px;color:#111;background:#d4cbff;padding:5px 8px;font-size:11px}.note{color:#bdbbc3;font-size:16px}
    `,`<header><h1>Opening sequence</h1><small>Directed by HXM / Motion study</small></header><main>` +
    storyboard.map(([time,beat,frame,description],i)=>`<figure><div class="shot ${frame}"><div class="scene"></div>
      ${i<3?`<img class="mark" src="${logo}">`:`<img class="nav" src="${logo}"><p class="head">We make brands<br><i>impossible</i><br>to ignore.</p>`}
      ${i===5?'<span class="actions">Enquire ↗</span>':''}</div><figcaption>${time} · ${beat}</figcaption><p class="note">${description}</p></figure>`).join('')+
    '<footer style="grid-column:1/-1"><span>Compositional keyframes · illustrations for production</span><span>Reduced motion opens directly on the final frame.</span></footer></main>')
} finally {
  await browser.close()
}
