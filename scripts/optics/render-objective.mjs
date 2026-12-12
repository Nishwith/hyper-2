// Offline optical title artwork. Run from the sample directory with node.
// The browser supplies the raster surface and WebP codec; no network inputs.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'

const browser = await chromium.launch()
const page = await browser.newPage()
const output = 'public/assets/cinematic'
await mkdir(output, { recursive: true })
try {
  for (const [file, width, height, center, radius] of [
    ['objective.webp', 1920, 1024, 0.746, 0.526],
    ['objective-mobile.webp', 880, 900, 0.64, 0.535],
  ]) {
    const picture = await page.evaluate(({width, height, center, radius}) => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      const pixels = ctx.createImageData(width, height)
      const { exp, cos, sin, atan2, hypot, max, min, abs, pow, PI, floor } = Math
      const tau = PI*2
      const gauss = (x, s) => exp(-x*x/(2*s*s))
      const positive = (v) => max(0, v)
      const angle = (a, b) => atan2(sin(a-b),cos(a-b))
      const soft = (lo,hi,x) => { const t = max(0,min(1,(x-lo)/(hi-lo))); return t*t*(3-2*t) }
      const fract = x => x-floor(x)
      const size = height * radius
      const tilt = -0.72
      const c = cos(tilt)
      const s = sin(tilt)
      for (let y=0; y<height; y++) {
        for (let x=0; x<width; x++) {
          const px = (x - width*center)/size
          const py = (y - height*0.515)/size
          const u=(c*px+s*py)/1.03
          const v=(-s*px+c*py)/0.82
          const r=hypot(u,v), a=atan2(v,u)
          const noise = fract(sin((x+0.07)*81.183+(y+0.13)*38.91)*43758.5453) - 0.5
          const haze = gauss(px-0.2,1.36)*gauss(py+0.24,0.72)
          let red=9+5*haze, green=10+6*haze, blue=14+12*haze
          // Outer housing recedes into the upper-right. Parallel turns of the grip
          // track a copper-cut barrel with brushed shoulders on either end.
          const backV=v+0.60
          const edge = Math.sqrt(max(0,1-u*u))
          if(abs(u)<1 && backV>=-edge && v< -edge){
            const depth=(-v-edge)/0.6
            const cross=(u+0.58)
            const key=gauss(cross,0.33)+0.62*gauss(u-0.8,0.18)
            const spiral = fract(depth*13.2 + 0.18*u)
            const ribs = 0.23+0.66*gauss(spiral-0.18,0.11)
            const knurl=0.74+0.26*cos(atan2(u,edge)*245)
            const reflect=(19+62*key)*ribs*knurl * (0.54+0.46*sin(depth*PI))
            red=5+reflect*.74; green=6+reflect*.75; blue=10+reflect*1.15
            const shoulder = gauss(depth-.035,.013)+gauss(depth-.94,.014)
            red+=shoulder*key*72; green+=shoulder*key*78; blue+=shoulder*key*98
          }
          if(r<=1){
            const mainLight=gauss(angle(a,-1.95),.54)
            const broad=gauss(angle(a,1.23),.57)
            const rim=gauss(angle(a,-.2),.37)
            const silver=0.12+0.87*mainLight+0.49*broad+0.36*rim
            const key=mainLight+0.44*broad
            const flutes=0.59+0.41*cos(r*1050+sin(a*7)*.06)
            const base=8+silver*24+silver*4*flutes
            red=base*.79; green=base*.83; blue=base
            // Reducing rings, chamfers, dry blackened threads and retaining ring.
            const peaks=[
              [0.996,.0024,145],[.988,.006,96],[.975,.002,40],[.957,.0024,71],
              [.928,.004,106],[.920,.0018,118],[.899,.0025,94],
              [.839,.002,65],[.824,.005,100],[.809,.0028,78],[.79,.004,123],
              [.765,.0035,146],[.739,.0023,85],[.71,.005,127],
            ]
            if(r>.704){
              let metal=0
              for(const [p,spread,brightness] of peaks) if(abs(r-p)<spread*4) metal+=gauss(r-p,spread)*brightness
              const lathed=soft(.716,.74,r)*(1-soft(.898,.912,r))
              const teeth=pow(.5+.5*cos(r*813),4)*lathed
              const energy=(metal+teeth*29)*silver
              red+=energy*.88; green+=energy*.91; blue+=energy
              if(r>.933&&r<.957){
                const mark=abs(fract((a/tau+1)*156+.5)-.5)
                const tick=gauss(mark,.072)*soft(.936,.942,r)*(1-soft(.950,.955,r))
                red+=tick*(21+48*silver);green+=tick*(24+54*silver);blue+=tick*(34+62*silver)
              }
            } else {
              // Seven interleaving iris leaves. The opening is polygonal and
              // every seam extends tangentially from its vertex, as on an iris.
              const n=7, period=tau/n, aperture=.159
              const bladeTurn=Math.acos(min(1,aperture/max(aperture,r)))
              const seam=fract((a+bladeTurn-.18)/period)
              const hole=aperture/cos(((a-.18+5*tau+period/2)%period)-period/2)
              const blade= r>hole ? 1 : 0
              const leaf=blade*(7+15*seam+13*positive(cos(a+1.1))+.55*noise)
              const bladeEdge=blade*gauss(min(seam,1-seam),.012)*23
              const bowl=gauss(r-.52,.23)
              red=6+leaf*.74+bladeEdge*.62+5*bowl
              green=7+leaf*.79+bladeEdge*.72+6*bowl
              blue=12+leaf*1.1+bladeEdge+17*bowl
              // Reflected studio stripboxes follow the aspheric surface.
              // Coating tint and displaced secondary image model internal bounce.
              const bands=[
                [.647,.008,-1.70,0.83,69,81,150],
                [.613,.019,2.54,.65,43,52,155],
                [.59,.074,-2.05,.74,23,29,116],
                [.532,.029,-2.25,.61,74,63,147],
                [.503,.006,-2.3,.52,141,134,185],
                [.478,.013,-2.25,.63,72,63,143],
                [.431,.045,-2.53,.6,51,41,128],
                [.371,.009,-2.37,.45,56,42,113],
                [.322,.028,.88,.60,33,46,91],
                [.281,.003,.72,.38,48,79,94],
              ]
              for(const [p,spread,ang,arc,rr,gg,bb] of bands){
                const k=gauss(angle(a,ang),arc)
                if(k<.004) continue
                const shifted=p+0.09*cos(a-.2)+.028*cos(2*a+.8)
                const intensity=k*gauss(r-shifted,spread)
                red+=rr*intensity;green+=gg*intensity;blue+=bb*intensity
              }
              const window=(u+.41)+.52*(v+.17)+.33*(v+.17)**2
              const strip=gauss(window,.033)*gauss(v+.22,.19)
              const inset=gauss(window-.062,.011)*gauss(v+.24,.13)
              red+=86*strip+66*inset;green+=91*strip+61*inset;blue+=113*strip+99*inset
              const edgeSheen=gauss(r-.698,.004)*(13+key*121)
              red+=edgeSheen*.72;green+=edgeSheen*.77;blue+=edgeSheen
            }
          }
          const vignette=1-.22*min(1,hypot((x/width-.5)*1.45,(y/height-.5)*1.35))
          const i=(y*width+x)*4
          pixels.data[i]=red*vignette+noise*1.3
          pixels.data[i+1]=green*vignette+noise*1.3
          pixels.data[i+2]=blue*vignette+noise*1.3
          pixels.data[i+3]=255
        }
      }
      ctx.putImageData(pixels,0,0)
      return canvas.toDataURL('image/webp',.91).split(',')[1]
    },{width,height,center,radius})
    const data=Buffer.from(picture,'base64')
    await writeFile(output+'/'+file,data)
    console.log(file, width, height, data.length)
  }
} finally {
  await browser.close()
}
