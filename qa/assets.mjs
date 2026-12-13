import sharp from 'sharp'
import { readFileSync, writeFileSync } from 'node:fs'
const sizes = {
  operator: 900,
  muse: 800,
  boards: 720,
  identity: 1120,
  sprint: 1920,
  profile: 800,
}
// Three source compositions. Export the distinct panels at their own display
// sizes so that the existing animated layers never download the whole sheet.
const studies = {
  identity: ['identity', sizes.identity],
  'sound-portrait': ['sound', 526, [2, 2, 526, 1118]],
  'sound-square': ['sound', 760, [532, 2, 868, 769]],
  'sound-wave': ['sound', 868, [532, 776, 868, 344]],
}
const placements = ['ocean', 'billboard', 'street', 'tram', 'station', 'phone']
placements.forEach((name, i) => {
  studies['reach-' + name] = [
    'reach',
    360,
    [(i % 3) * 512 + 3, Math.floor(i / 3) * 512 + 3, 506, 506],
  ]
})

// The original is a diptych. Split on the centre seam before resampling
// so neither WebP can contain pixels from the neighbouring exposure.
const pottery = {
  'clay-portrait': ['clay', 768, [0, 0, 768, 1024]],
  'clay-hands': ['clay', 768, [768, 0, 768, 1024]],
}
const onlyPottery = process.argv.includes('--pottery')
const onlyStudies = process.argv.includes('--service-art')
const partial = onlyStudies || onlyPottery
const info = partial
  ? JSON.parse(readFileSync('docs/renditions.json', 'utf8'))
  : {}
const jobs = partial
  ? {}
  : Object.fromEntries(
      Object.entries(sizes).map(([name, width]) => [name, [name, width]]),
    )
for (const [name, [master, width, crop]] of Object.entries({
  ...jobs,
  ...(!onlyPottery && studies),
  ...(!onlyStudies && pottery),
})) {
  const src = sharp('originals/' + master + '.png')
  if (crop) {
    const [left, top, width, height] = crop
    src.extract({ left, top, width, height })
  }
  const small = master === 'clay' ? 540 : Math.round(width * 0.55)
  for (const w of [width, small]) {
    const key = name + (w === width ? '' : '-small')
    info[key] = await src
      .clone()
      .resize(w)
      .webp({ quality: master === 'clay' ? 92 : 84 })
      .toFile('public/art/' + key + '.webp')
  }
}
writeFileSync('docs/renditions.json', JSON.stringify(info, null, 2))
if (partial) process.exit(0)
// Original procedural flecks for uncoated paper
let seed = 23
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const pixels = Buffer.alloc(360 * 360)
for (let i = 0; i < pixels.length; i++)
  pixels[i] = rand() < 0.005 ? 0 : Math.round(120 + 130 * rand())
await sharp(pixels, { raw: { width: 360, height: 360, channels: 1 } })
  .webp({ quality: 70 })
  .toFile('public/art/grain.webp')
