import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import process from '../shared/content/process.json'
import { folio } from './Exhibition'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const shots = [
  [
    'discover',
    'A grapefruit drink prototype, audience notes and poolside photographs on a strategist’s desk.',
  ],
  [
    'concept',
    'A hand-cut Stay Cool poster pinned beside a diving storyboard, colour swatches and lettering studies.',
  ],
  [
    'create',
    'A studio camera and monitor frame the orange can on ice against a cobalt backdrop.',
  ],
  [
    'launch',
    'The Stay Cool campaign on a city billboard, street posters and a phone.',
  ],
]
const stages = process.entries
const desktop =
  '(min-width: 1024px) and (min-height: 700px) and (max-aspect-ratio: 2/1) and (prefers-reduced-motion: no-preference)'

export default function Process() {
  const root = useRef<HTMLElement>(null)
  const scroll = useRef<ScrollTrigger | null>(null)

  function choose(index: number) {
    const track = scroll.current
    if (!track) return
    const progress = (index + 0.5) / stages.length
    window.scrollTo({
      top: track.start + progress * (track.end - track.start),
      behavior: 'instant',
    })
  }

  useGSAP(
    () => {
      const section = root.current!
      const page = section.querySelector<HTMLElement>('.process-page')!
      const panels = Array.from(
        page.querySelectorAll<HTMLElement>('.process-shot'),
      )
      const photos = panels.map((panel) => panel.querySelector('img')!)
      const controls = Array.from(page.querySelectorAll('button'))
      const count = page.querySelector('output')!
      const meter = page.querySelector<HTMLElement>('.process-meter i')!

      // Fetch the entire sequence together, even if the later shots are below the fold.
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return
          photos.forEach((image) => {
            image.loading = 'eager'
          })
          observer.disconnect()
        },
        { rootMargin: '200% 0px' },
      )
      observer.observe(section)

      const media = gsap.matchMedia()
      // GSAP records the real position before reverting media contexts and
      // restores it in the same refresh, before paint. When motion resumes
      // here, measure from zero so completed one-shot triggers above this
      // section cannot remove themselves mid-refresh (GSAP 3.15.1).
      const position = ScrollTrigger.getScrollFunc(window)
      const reduce = '(prefers-reduced-motion: reduce)'
      media.add(reduce, () => () => {
        if (matchMedia(reduce).matches || !section.isConnected) return
        const rect = section.getBoundingClientRect()
        if (rect.top < innerHeight && rect.bottom > 0) position(0)
      })
      media.add(desktop, () => {
        section.dataset.showcase = ''
        const cursor = { beat: 0 }
        let active = -1
        const ready = photos.map((img) => img.complete && img.naturalWidth > 0)
        // A short wipe straddles each boundary. The lower photograph stays opaque
        // throughout, including when a slow network holds up the requested frame.
        function paint() {
          const boundary = Math.round(cursor.beat)
          const mix = gsap.utils.clamp(
            0,
            1,
            (cursor.beat - boundary + 0.13) / 0.26,
          )
          const index = Math.min(stages.length - 1, Math.floor(cursor.beat))
          if (!ready[index] && active !== -1) return
          const wipe =
            boundary > 0 &&
            boundary < stages.length &&
            ready[boundary] &&
            ready[boundary - 1] &&
            mix > 0 &&
            mix < 1
          panels.forEach((panel, i) => {
            const incoming = wipe && i === boundary
            const visible = wipe ? incoming || i === boundary - 1 : i === index
            panel.style.visibility = visible ? 'visible' : 'hidden'
            panel.style.clipPath = incoming
              ? 'inset(0 0 0 ' + (1 - mix) * 100 + '%)'
              : ''
          })
          const shown = wipe ? boundary + mix : index + 1
          meter.style.transform = 'scaleX(' + shown / stages.length + ')'
          if (active === index) return
          active = index
          controls.forEach((button, i) => {
            if (i === index) button.setAttribute('aria-current', 'step')
            else button.removeAttribute('aria-current')
          })
          count.textContent = folio(index + 1)
        }
        const loaded = (event: Event) => {
          ready[photos.indexOf(event.target as HTMLImageElement)] = true
          paint()
        }
        photos.forEach((img) => img.addEventListener('load', loaded))
        paint()
        const sequence = gsap
          .timeline({ paused: true, onUpdate: paint })
          .to(cursor, {
            beat: stages.length,
            duration: stages.length,
            ease: 'none',
          })
        scroll.current = ScrollTrigger.create({
          trigger: section,
          pin: page,
          start: 'top top',
          end: '+=200%',
          animation: sequence,
          scrub: true,
        })
        return () => {
          delete section.dataset.showcase
          scroll.current = null
          photos.forEach((img) => img.removeEventListener('load', loaded))
          panels.forEach((panel) => {
            panel.style.removeProperty('visibility')
            panel.style.removeProperty('clip-path')
          })
          controls.forEach((button) => button.removeAttribute('aria-current'))
          meter.style.removeProperty('transform')
        }
      })
      return () => {
        observer.disconnect()
        media.revert()
      }
    },
    { scope: root },
  )

  return (
    <section id="process" ref={root} aria-labelledby="process-title">
      <div className="process-page">
        <header>
          <h2 id="process-title">
            From brief to <span>breakthrough.</span>
          </h2>
          <p>Our process</p>
        </header>
        <div className="process-spread">
          <div className="process-caption">
            <p>
              Anatomy of a campaign <span>Fictional beverage concept</span>
            </p>
            <span className="process-meter" aria-hidden="true">
              <i />
            </span>
            <span className="process-count" aria-hidden="true">
              <output>01</output> / 04
            </span>
          </div>
          <ol>
            {stages.map(({ name, description }, i) => {
              const [id, alt] = shots[i]
              const src = '/art/process/' + id + '-'
              return (
                <li key={id}>
                  <h3>
                    <span id={'step-' + id}>
                      <b>{folio(i + 1)}</b>
                      {name}
                    </span>
                    <button
                      type="button"
                      aria-labelledby={'step-' + id}
                      aria-controls={'shot-' + id}
                      aria-describedby={'copy-' + id}
                      onClick={() => choose(i)}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 54 22"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M2 13Q21 8 50 11M38 2L51 11 38 20" />
                      </svg>
                    </button>
                  </h3>
                  <div className="process-shot" id={'shot-' + id}>
                    <img
                      width="1536"
                      height="1024"
                      alt={alt}
                      loading="lazy"
                      src={src + '900.webp'}
                      srcSet={
                        src +
                        '540.webp 540w, ' +
                        src +
                        '900.webp 900w, ' +
                        src +
                        '1536.webp 1536w'
                      }
                      sizes={
                        '(max-width: 767px) 89vw, ' + desktop + ' 55vw, 43vw'
                      }
                    />
                  </div>
                  <p id={'copy-' + id}>{description}</p>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}
