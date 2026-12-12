import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { Arrow } from './Chrome'
import { Iris } from './Objects'
import { SequenceStage, type SequenceStageHandle } from './SequenceStage'
import agency from '../../shared/content/agency.json'

const key = 'hxm-beyond-opening'
function firstVisit() {
  if (location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  try { return !sessionStorage.getItem(key) } catch { return true }
}

const OPTICS_SEGMENTS = [
  { name: 'camera', dir: '/assets/cinematic/sequences/camera', count: 24 },
  { name: 'exploded-lens', dir: '/assets/cinematic/sequences/exploded-lens', count: 40 },
]

export function CinemaHero({ opticsRef }: { opticsRef?: React.RefObject<SequenceStageHandle | null> }) {
  const root = useRef<HTMLElement>(null)
  const localOptics = useRef<SequenceStageHandle>(null)
  const stageRef = opticsRef ?? localOptics
  const [intro, setIntro] = useState(firstVisit)

  const close = () => {
    setIntro(false)
    try { sessionStorage.setItem(key, '1') } catch { /* Optional session storage. */ }
  }

  useLayoutEffect(() => {
    if (!intro) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Tab' || event.key === 'Escape') close()
    }
    const timeout = window.setTimeout(close, 2000)
    document.addEventListener('keydown', escape)
    reduced.addEventListener('change', close)
    const context = gsap.context(() => {
      try {
        const mobile = matchMedia('(max-width: 760px)').matches
        if (mobile) gsap.set('.opening-veil', { '--ix': '50%', '--iy': '62%' })
        gsap.timeline({ onComplete: close })
          .from('.opening-mark', { opacity: 0.08, scale: 0.94, duration: 0.34, ease: 'power2.out' }, 0)
          .fromTo('.opening-light', { opacity: 0, scale: 0.72 }, { opacity: 0.9, scale: 1.08, duration: 0.56, ease: 'power2.out' }, 0.2)
          .from('.opening-iris', { scale: 0.62, rotate: -34, opacity: 0, duration: 0.44, ease: 'power2.out' }, 0.36)
          .to('.opening-mark, .opening-skip', { opacity: 0, duration: 0.24, ease: 'power2.in' }, 0.8)
          .to('.opening-iris', { scale: 2.5, rotate: 28, opacity: 0, duration: 0.58, ease: 'power2.inOut' }, 0.82)
          .to('.opening-veil', { '--ir': '160%', duration: 0.56, ease: 'power2.inOut' }, 0.82)
          .from('.hero-position, #hero-title', { y: 18, opacity: 0, duration: 0.46, stagger: 0.06, ease: 'power3.out' }, 1.12)
          .from('.hero-hud', { y: 12, opacity: 0, duration: 0.38, ease: 'power3.out' }, 1.32)
      } catch { close() }
    }, root)
    return () => {
      context.revert()
      clearTimeout(timeout)
      document.removeEventListener('keydown', escape)
      reduced.removeEventListener('change', close)
    }
  }, [intro])

  return (
    <section className="vision-scene" ref={root} aria-labelledby="hero-title">
      {intro && (
        <div className="opening">
          <div className="opening-veil" aria-hidden="true" />
          <div className="opening-light" aria-hidden="true" />
          <div className="opening-iris" aria-hidden="true"><Iris /></div>
          <img className="opening-mark" src="/assets/branding/hxm-mark.svg" width="76" height="76" alt="Hyperdrive X Media" />
          <button className="opening-skip" type="button" onClick={close}>Skip opening <Arrow /></button>
        </div>
      )}

      <div className="optics-track">
        {/* Scroll anchor right at peak exploded-lens composition (~68% progress) */}
        <div id="about" className="about-waypoint" tabIndex={-1} aria-hidden="true" />

        <div className="optics-sticky">
          <div className="cinema-hero">
            <div className="hero-frame" aria-hidden="true">
              <div className="hero-plate">
                <SequenceStage
                  id="optics"
                  ref={stageRef}
                  segments={OPTICS_SEGMENTS}
                  poster="/assets/cinematic/posters/hero-camera.webp"
                  alt="Hyperdrive X Media cinema camera rotating and separating into exploded precision glass and anodized aluminium optical elements"
                  mobileFocusX={0.54}
                  heroFitHeight={0.71}
                  heroTopOffset={0.033}
                  midShiftX={0.095}
                  priorityLoad
                />
              </div>
              <div className="hero-scrim" />
              <div className="aperture-bridge" />
              <div className="scene-blackout" />
            </div>

            {/* Scene 01 — Panel 1 centered composition */}
            <div className="hero-inner shell">
              <div className="hero-body">
                <p className="hero-position">Creative marketing &amp; content production</p>
                <h1 id="hero-title">We make brands<br />impossible to ignore.</h1>
              </div>

              <div className="hero-hud">

                <div className="hero-actions">
                  <a className="cta" href="/enquire/">Enquire now <Arrow /></a>
                  <a className="text-link" href="#feed">Explore work <Arrow /></a>
                </div>
                <a className="hero-discover" href="#about">Scroll to discover <span aria-hidden="true">↓</span></a>
              </div>
            </div>

            {/* Scene 02 — Panel 2 left editorial chapter over exploded lens */}
            <section className="philosophy-overlay" aria-labelledby="about-title">
              <div className="shell">
                <div className="philosophy-copy">
                  <h2 className="chapter-headline" id="about-title">Beyond<br />the lens</h2>
                  <p className="chapter-desc">{agency.entries[0].description}</p>
                  <ul className="beyond-pillars">
                    <li>Creative Marketing</li>
                    <li>Content Production</li>
                  </ul>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Reduced-motion / paused static fallback so Scene 02 remains cleanly stacked and readable */}
        <section className="philosophy-static" aria-labelledby="about-static-title">
          <div className="shell philosophy-static-grid">
            <div className="philosophy-copy">
              <h2 className="chapter-headline" id="about-static-title">Beyond<br />the lens</h2>
              <p className="chapter-desc">{agency.entries[0].description}</p>
              <ul className="beyond-pillars">
                <li>Creative Marketing</li>
                <li>Content Production</li>
              </ul>
            </div>
            <div className="philosophy-static-media">
              <img
                src="/assets/cinematic/posters/beyond-lens.webp"
                width="1280"
                height="720"
                alt="Exploded cinema prime lens showing multi-coated optical glass and iris assembly"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
        </section>
      </div>
    </section>
  )
}
