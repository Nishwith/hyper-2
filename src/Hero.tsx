import { useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import agency from '../shared/content/agency.json'
gsap.registerPlugin(useGSAP)
export function Arrow({ angle = 0 }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      style={{ rotate: angle + 'deg' }}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
    >
      <path d="M4 20 19 5M5 5h14v14" />
    </svg>
  )
}
export function Print({
  name,
  className = '',
  early = false,
}: {
  name: string
  className?: string
  early?: boolean
}) {
  return (
    <picture className={className}>
      <source
        media="(max-width: 720px)"
        srcSet={'/art/' + name + '-small.webp'}
      />
      <img
        alt=""
        src={'/art/' + name + '.webp'}
        loading={early ? 'eager' : 'lazy'}
        fetchPriority={early ? 'high' : 'auto'}
      />
    </picture>
  )
}
function Note({ children }: { children: string }) {
  return (
    <span className="note">
      {children}
      <svg
        viewBox="0 0 90 60"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M84 4Q21 6 15 53M6 35l9 19 15-14" />
      </svg>
    </span>
  )
}
export function Hero() {
  const hero = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const size = innerWidth < 720 ? 20 : 60
        gsap
          .timeline({
            defaults: {
              duration: 0.62,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
          })
          .from(document.querySelector('.mast .brand'), {
            y: -10,
            opacity: 0.4,
            duration: 0.32,
          })
          .from(
            '.shoot,.campaign',
            {
              x: (i) => (i ? size : -size),
              rotation: (i) => (i ? 6 : -6),
              opacity: 0.35,
              stagger: 0.05,
            },
            0.04,
          )
          .from(
            '.sketch,.poster,.note',
            { y: size * 0.55, rotation: 0, stagger: 0.04 },
            0.13,
          )
          .from('h1>span', { y: 24, opacity: 0.45, stagger: 0.055 }, 0.12)
          .from(
            '.mark',
            { scaleX: 0, transformOrigin: 'left center', duration: 0.38 },
            0.44,
          )
          .from(
            '.intro,.actions',
            { y: 10, opacity: 0.6, stagger: 0.05, duration: 0.35 },
            0.47,
          )
      })
      return () => mm.revert()
    },
    { scope: hero },
  )
  return (
    <section className="hero" ref={hero} aria-labelledby="promise">
      <div className="collage" aria-hidden="true">
        <div className="shoot">
          <div className="green-paper" />
          <div className="film">
            <Print early name="sprint" />
            <Print early name="sprint" />
          </div>
          <Print early name="operator" className="operator" />
          <div className="sketch">
            <Print early name="boards" />
            <i />
          </div>
          <Note>On set</Note>
        </div>
        <div className="campaign">
          <div className="type-sheet">
            Aa
            <span>
              abcdefghijklm
              <br />
              nopqrstuvwxyz
            </span>
          </div>
          <Print early name="muse" className="muse" />
          <div className="poster">
            LOUD<span>✳</span>
          </div>
          <div className="chips">
            <i />
            <i />
            <i />
            <i />
          </div>
          <Note>Brand voice</Note>
        </div>
      </div>
      <div className="hero-copy">
        <p className="position">{agency.entries[0].positioning}</p>
        <h1 id="promise">
          <span>
            We make <em>brands</em>
          </span>{' '}
          <span>impossible</span>{' '}
          <span>
            to{' '}
            <em>
              ignore.
              <i className="mark" />
            </em>
          </span>
        </h1>
        <p className="intro">
          Strategy meets creativity. We help businesses and founders build
          brands people notice, remember and trust.
        </p>
        <div className="actions">
          <a className="cta" href="/enquire/">
            Enquire now <Arrow />
          </a>
          <a className="work-link" href="#feed">
            See our work <Arrow angle={90} />
          </a>
        </div>
      </div>
      <a className="scroll" href="#about">
        <Arrow angle={135} />
        Scroll to explore
      </a>
    </section>
  )
}
