import type { RefObject } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
gsap.registerPlugin(ScrollTrigger, useGSAP)
export function useAssemblies(root: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const media = gsap.matchMedia()
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const enter = (trigger: string) =>
          gsap.timeline({
            defaults: {
              ease: 'power3.out',
              duration: 0.85,
              clearProps: 'transform,opacity',
            },
            scrollTrigger: {
              trigger: root.current!.querySelector(trigger),
              start: 'top 94%',
              once: true,
            },
          })
        enter('.board')
          .from('.board picture', { rotation: 6, scale: 0.95 })
          .from(
            '.palette,.specimen',
            { x: (i) => (i ? 44 : -38), y: 24, rotation: 0, stagger: 0.12 },
            0,
          )
          .from('.annotation', { opacity: 0.25 }, 0.32)
        enter('.cinema')
          .from('.pencil', { x: -48, rotation: -7 })
          .from('.guide', { scale: 1.22 }, 0.08)
          .from(
            '.cinema picture:first-child',
            { opacity: 0.34, scale: 1.055 },
            0.12,
          )
          .from('.cuts i', { scaleX: 0.3, stagger: 0.04 }, 0.26)
        enter('.story')
          .from('.potter', { y: 42 })
          .from('.hands', { y: -35 }, 0.13)
          .from('.hands figcaption', { x: 24 }, 0.24)
        enter('.cover')
          .from('.cover span', { xPercent: -20, opacity: 0.25 })
          .from('.cover b', { rotation: 45, scale: 0.6 }, 0.1)
        enter('.formats')
          .from('.square', { xPercent: -32, yPercent: 25, rotation: -6 })
          .from('.vertical', { xPercent: 28, rotation: 6 }, 0)
          .from('.banner', { yPercent: -38, scale: 0.85 }, 0.12)
        enter('.relay')
          .from('.relay path', {
            strokeDashoffset: 1,
            duration: 1.25,
            stagger: 0.02,
          })
          .from('.relay picture', { scale: 0.45, stagger: 0.08 }, 0.08)
      })
      return () => media.revert()
    },
    { scope: root },
  )
}
