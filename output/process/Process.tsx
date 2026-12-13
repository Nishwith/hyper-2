import { useRef, useState, useEffect } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import process from '../shared/content/process.json'
import { Print } from './Hero'
import { folio } from './Exhibition'

function Study({ stage }: { stage: number }) {
  return (
    <div
      id={'art-' + stage}
      className={'study study-' + stage}
      role="img"
      aria-label={
        [
          'Studying light and movement in a running photograph',
          'Sequencing a storyboard and colours',
          'Framing the runner with a camera',
          'Adapting the same frame to three formats',
        ][stage]
      }
    >
      {stage === 0 ? (
        <>
          <div className="reference">
            <Print name="sprint" />
            <span>Light & movement</span>
          </div>
          <div className="lens">
            <Print name="sprint" />
          </div>
          <span className="memo">
            What catches
            <br />
            your eye?
          </span>
          <svg className="pencil-line" viewBox="0 0 170 95">
            <path d="M159 8Q52 2 16 84M6 59L14 86 46 72" />
          </svg>
        </>
      ) : stage === 1 ? (
        <>
          <div className="frames">
            <Print name="boards" />
          </div>
          <span className="memo">Follow the runner</span>
          <div className="inks">
            <i />
            <i />
            <i />
          </div>
          <svg className="circle" viewBox="0 0 240 140">
            <path d="M150 10C60 -3 -20 52 22 102S236 133 229 63C222 3 78 -2 44 32" />
          </svg>
        </>
      ) : stage === 2 ? (
        <>
          <div className="viewfinder">
            <Print name="sprint" />
            <i />
          </div>
          <Print name="operator" className="crew" />
          <span className="memo">Into the light</span>
        </>
      ) : (
        <>
          <div className="posters">
            {[1, 2, 3].map((n) => (
              <Print key={n} name="sprint" />
            ))}
          </div>
          <span className="memo">One story, many cuts</span>
          <svg className="signals" viewBox="0 0 100 100">
            <path d="M9 9Q83 14 92 87M11 28Q68 32 72 89M11 48Q49 53 52 91" />
          </svg>
        </>
      )}
    </div>
  )
}
export default function Process() {
  const root = useRef<HTMLElement>(null)
  const [chosen, set] = useState(0)
  const [expanded, toggle] = useState([0])
  const [mobile, resize] = useState(
    () => matchMedia('(max-width:700px)').matches,
  )
  useEffect(() => {
    const mq = matchMedia('(max-width:700px)')
    const change = () => resize(mq.matches)
    mq.addEventListener('change', change)
    return () => mq.removeEventListener('change', change)
  }, [])
  function pick(i: number) {
    if (mobile)
      toggle((current) =>
        current.includes(i) ? current.filter((n) => n !== i) : [...current, i],
      )
    set(i)
  }
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const enter = {
          trigger: root.current!.querySelector('ol'),
          once: true,
          start: 'top 96%',
        }
        gsap.from('.thread', {
          scrollTrigger: enter,
          scaleY: 0,
          transformOrigin: 'top',
          duration: 1.05,
          ease: 'power2.out',
        })
        gsap.from('.stage-index', {
          scrollTrigger: { ...enter },
          x: -14,
          opacity: 0.5,
          stagger: 0.08,
          duration: 0.48,
          clearProps: 'opacity,transform',
        })
      })
      return () => mm.revert()
    },
    { scope: root },
  )
  return (
    <section id="process" ref={root} aria-labelledby="process-title">
      <header>
        <h2 id="process-title">
          From brief to
          <br /> breakthrough.
        </h2>
        <p>Our process</p>
      </header>
      <ol>
        {process.entries.map((s, i) => (
          <li
            className="stage"
            data-active={mobile ? expanded.includes(i) : chosen === i}
            key={s.name}
          >
            {i === 0 && <span className="thread" aria-hidden="true" />}
            <h3>
              <button
                aria-expanded={mobile ? expanded.includes(i) : undefined}
                aria-pressed={mobile ? undefined : chosen === i}
                aria-controls={'art-' + i}
                onClick={() => pick(i)}
                aria-describedby={'detail-' + i}
              >
                <span className="stage-index">{folio(i + 1)}</span>
                {s.name}
                <span className="pointer" aria-hidden="true">
                  ↗
                </span>
              </button>
            </h3>
            <p id={'detail-' + i}>{s.description}</p>
            <Study stage={i} />
          </li>
        ))}
      </ol>
    </section>
  )
}
