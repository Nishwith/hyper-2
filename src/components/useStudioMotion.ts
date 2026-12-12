import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { SequenceStageHandle } from './SequenceStage'
import { publishMotionState } from './DebugMotionHUD'

gsap.registerPlugin(ScrollTrigger)

function describeOpticsChapter(p: number): string {
  if (p < 0.16) return 'Scene 01 — The Statement'
  if (p < 0.34) return 'Scene 01→02 — Camera Rotation'
  if (p < 0.54) return 'Scene 01→02 — Lens Detachment'
  if (p < 0.84) return 'Scene 02 — Beyond the Lens'
  return 'Scene 02→03 — Aperture Transit'
}

export function useStudioMotion(home: boolean) {
  const root = useRef<HTMLElement>(null)
  const opticsRef = useRef<SequenceStageHandle | null>(null)
  const notebookRef = useRef<SequenceStageHandle | null>(null)
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)

  useLayoutEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setReduced(query.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])

  useLayoutEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'paused' : 'on'
    publishMotionState({ reduced, paused: false })
    if (!home || reduced || !root.current) return
    const element = root.current
    const media = gsap.matchMedia()
    const navLinks = gsap.utils.toArray<HTMLAnchorElement>('.engine-nav a', element)
    const setActiveService = (index: number) => {
      navLinks.forEach((link, i) => {
        const active = i === index
        link.classList.toggle('is-active', active)
        if (active) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      })
    }

    const triggerState = {
      opticsActive: false,
      opticsProgress: 0,
      notebookActive: false,
      notebookProgress: 0,
    }

    media.add('(prefers-reduced-motion: no-preference)', () => {
      const plate = element.querySelector<HTMLElement>('.hero-plate')
      const opticsTrack = element.querySelector<HTMLElement>('.optics-track')

      if (opticsTrack && plate) {
        const opticsTl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: opticsTrack,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.08,
            invalidateOnRefresh: true,
            onToggle: (self) => {
              triggerState.opticsActive = self.isActive
              publishMotionState({ triggers: { ...triggerState } })
            },
            onUpdate: (self) => {
              opticsRef.current?.setProgress(self.progress)
              triggerState.opticsProgress = self.progress
              triggerState.opticsActive = self.isActive
              const ch = triggerState.notebookActive ? 'Scene 03 — Brand Strategy' : describeOpticsChapter(self.progress)
              publishMotionState({ chapter: ch, triggers: { ...triggerState } })
              if (self.progress >= 0.45 && self.progress <= 0.92) setActiveService(0)
            },
          },
        })

        // Keep authoritative scrub timeline synchronized with camera -> exploded lens -> obsidian aperture match-cut
        opticsTl
          .fromTo(plate, { scale: 1 }, { scale: 1.03, duration: 0.35 }, 0)
          .to(plate, { scale: 1.0, duration: 0.45 }, 0.4)
          .to('.hero-body', { y: -36, opacity: 0, duration: 0.16, ease: 'power2.in' }, 0.14)
          .to('.hero-hud', { y: 18, opacity: 0, duration: 0.12, ease: 'power2.in' }, 0.09)
          .set('.hero-body,.hero-hud', { visibility:'hidden' }, 0.30)
          .fromTo(
            '.philosophy-overlay .philosophy-copy',
            { y: 28, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.16, ease: 'power3.out' },
            0.54
          )
          .to('.philosophy-overlay .philosophy-copy', { y: -22, opacity: 0, duration: 0.12, ease: 'power2.in' }, 0.84)
          .fromTo('.aperture-bridge', { opacity: 0 }, { opacity: 0.72, duration: 0.1, ease: 'power2.in' }, 0.85)
          .fromTo('.scene-blackout', { opacity: 0 }, { opacity: 0.76, duration: 0.05, ease: 'power1.inOut' }, 0.92)
      }

      // Scene 03 — Brand Strategy storyboard notebook entering seamlessly out of obsidian #080808
      const notebookTrack = element.querySelector<HTMLElement>('.notebook-track')
      if (notebookTrack) {
        const nbTl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: notebookTrack,
            start: 'top 74%',
            end: 'bottom bottom',
            scrub: 0.08,
            invalidateOnRefresh: true,
            onToggle: (self) => {
              triggerState.notebookActive = self.isActive
              if (self.isActive) setActiveService(0)
              publishMotionState({
                chapter: self.isActive ? 'Scene 03 — Brand Strategy' : describeOpticsChapter(triggerState.opticsProgress),
                triggers: { ...triggerState }
              })
            },
            onUpdate: (self) => {
              notebookRef.current?.setProgress(self.progress)
              triggerState.notebookProgress = self.progress
              triggerState.notebookActive = self.isActive
              publishMotionState({
                chapter: self.isActive ? 'Scene 03 — Brand Strategy' : describeOpticsChapter(triggerState.opticsProgress),
                triggers: { ...triggerState }
              })
            },
          },
        })
        nbTl
          .fromTo('.notebook-entry-veil', { opacity: 0.35 }, { opacity: 0, duration: 0.08, ease: 'power1.out' }, 0)
          .fromTo('.notebook-copy', { y: 12, opacity: 0.7 }, { y: 0, opacity: 1, duration: 0.22, ease: 'power2.out' }, 0.06)
          .to('.notebook-copy', { y: -8, opacity: 0.88, duration: 0.14, ease: 'power2.in' }, 0.88)
      }

      gsap.utils.toArray<HTMLElement>('.engine-sequence .service-scene', element).forEach((scene, idx) => {
        const serviceIdx = idx + 1
        ScrollTrigger.create({
          trigger: scene,
          start: 'top 52%',
          end: 'bottom 52%',
          onToggle: (self) => {
            if (self.isActive) setActiveService(serviceIdx)
          },
        })
        const aperture = scene.querySelector('.study-aperture')
        const stPlate = scene.querySelector('.study-plate')
        const rim = scene.querySelector('.study-rim')
        const copy = scene.querySelector('.service-copy')
        gsap.fromTo(
          aperture,
          { clipPath: 'inset(7% 3% 7% 3%)', rotateY: serviceIdx % 2 ? -5 : 5, rotateX: 3 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            rotateY: 0,
            rotateX: 0,
            ease: 'power2.out',
            scrollTrigger: { trigger: scene, start: 'top 92%', end: 'top 44%', scrub: 0.35 },
          }
        )
        gsap.fromTo(
          stPlate,
          { scale: 1.07, yPercent: 2.5 },
          {
            scale: 1,
            yPercent: -2.5,
            ease: 'none',
            scrollTrigger: { trigger: scene, start: 'top 92%', end: 'bottom 20%', scrub: 0.4 },
          }
        )
        gsap.fromTo(
          rim,
          { xPercent: -26, opacity: 0.25 },
          {
            xPercent: 24,
            opacity: 0.82,
            ease: 'none',
            scrollTrigger: { trigger: scene, start: 'top 90%', end: 'bottom 25%', scrub: 0.35 },
          }
        )
        gsap.fromTo(
          copy,
          { y: 18, opacity: 0.3 },
          {
            y: 0,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: { trigger: scene, start: 'top 86%', end: 'top 50%', scrub: 0.3 },
          }
        )
      })

      gsap.timeline({ scrollTrigger: { trigger: '.audience', start: 'top 92%', end: 'center 55%', scrub: 0.4 } })
        .fromTo('.audience-plate', { scale: 1.1, xPercent: 4, opacity: 0.65 }, { scale: 1, xPercent: -2, opacity: 1 }, 0)
        .fromTo('.stats dt', { clipPath: 'inset(0 0 42% 0)', y: 10 }, { clipPath: 'inset(0 0 0% 0)', y: 0, stagger: 0.06 }, 0.1)

      gsap.fromTo(
        '.brand-names li',
        { x: (i: number) => (i % 2 ? 1 : -1) * (10 + (i % 3) * 6), opacity: 0.4 },
        { x: 0, opacity: 1, stagger: 0.05, scrollTrigger: { trigger: '.brand-names', start: 'top 92%', end: 'center 52%', scrub: 0.35 } }
      )

      gsap.utils.toArray<HTMLElement>('.portrait', element).forEach((portrait, i) => {
        gsap.timeline({ scrollTrigger: { trigger: portrait, start: 'top 92%', end: 'center 52%', scrub: 0.4 } })
          .fromTo(portrait, { clipPath: i ? 'inset(0 0 0 18%)' : 'inset(0 18% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }, 0)
          .fromTo(portrait.querySelector('img'), { scale: 1.14, yPercent: 2.5 }, { scale: 1.02, yPercent: 0 }, 0)
      })

      gsap.utils.toArray<HTMLElement>('.process-row', element).forEach((row) => {
        const frame = row.querySelector('.study-aperture, .process-lens')
        const img = row.querySelector('img')
        const rim = row.querySelector('.study-rim')
        gsap.fromTo(
          frame,
          { clipPath: 'inset(0 10% 0 0)' },
          { clipPath: 'inset(0 0% 0 0)', ease: 'power2.out', scrollTrigger: { trigger: row, start: 'top 92%', end: 'top 48%', scrub: 0.35 } }
        )
        if (img) {
          gsap.fromTo(
            img,
            { scale: 1.07 },
            { scale: 1, ease: 'none', scrollTrigger: { trigger: row, start: 'top 92%', end: 'bottom 25%', scrub: 0.4 } }
          )
        }
        if (rim) {
          gsap.fromTo(
            rim,
            { xPercent: -22, opacity: 0.3 },
            { xPercent: 20, opacity: 0.78, ease: 'none', scrollTrigger: { trigger: row, start: 'top 90%', end: 'bottom 30%', scrub: 0.35 } }
          )
        }
      })

      gsap.fromTo(
        '.final-rays i',
        { scaleX: 0.65, opacity: 0.25, x: (i: number) => (i % 2 ? -54 : 54) },
        { scaleX: 1, opacity: 1, x: 0, scrollTrigger: { trigger: '.final-frame', start: 'top bottom', end: 'center 57%', scrub: 0.5 } }
      )
    }, element)

    media.add('(min-width: 1000px) and (min-height: 660px) and (prefers-reduced-motion: no-preference)', () => {
      const strip = element.querySelector<HTMLElement>('.filmstrip')!
      const distance = () => Math.max(0, strip.scrollWidth - window.innerWidth)
      const travel = gsap.to(strip, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: '.gallery',
          pin: '.gallery-window',
          start: 'top top+=72',
          end: () => '+=' + Math.max(520, distance() * 0.72),
          scrub: true,
          invalidateOnRefresh: true,
        },
      })

      gsap.utils.toArray<HTMLElement>('.portfolio-still img', strip).forEach((img) => {
        gsap.fromTo(
          img,
          { scale: 1.07 },
          {
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: img.closest('.film-frame')!,
              containerAnimation: travel,
              start: 'left right',
              end: 'center center',
              scrub: true,
            },
          }
        )
      })

      const focus = (event: FocusEvent) => {
        if (!(event.target instanceof HTMLElement) || !event.target.closest('.film-frame')) return
        const box = event.target.getBoundingClientRect()
        if (box.left >= 10 && box.right <= window.innerWidth - 10) return
        const offset = event.target.closest<HTMLElement>('.film-frame')!.offsetLeft
        const trigger = travel.scrollTrigger!
        window.scrollTo(0, trigger.start + gsap.utils.clamp(0, 1, (offset - 90) / Math.max(1, distance())) * (trigger.end - trigger.start))
        trigger.update()
      }
      strip.addEventListener('focusin', focus)
      return () => strip.removeEventListener('focusin', focus)
    }, element)

    media.add('(max-width: 999px) and (prefers-reduced-motion: no-preference)', () => {
      gsap.utils.toArray<HTMLElement>('.portfolio-still img', element).forEach((img) => {
        gsap.fromTo(
          img,
          { scale: 1.06 },
          { scale: 1, ease: 'none', scrollTrigger: { trigger: img.closest('.film-frame')!, start: 'top 95%', end: 'top 45%', scrub: true } }
        )
      })
    }, element)

    document.fonts?.ready.then(() => ScrollTrigger.refresh())
    return () => media.revert()
  }, [home, reduced])

  return { root, reduced, opticsRef, notebookRef }
}
