import { useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { Arrow, Print } from './Hero'
import Services from './Services'
import Exhibition, { folio } from './Exhibition'
import Process from './Process'
import founders from '../shared/content/founders.json'
import stats from '../shared/content/statistics.json'
import clients from '../shared/content/brands.json'
import agency from '../shared/content/agency.json'
import contacts from '../shared/content/contact.json'
import './editorial.css'
import './process.css'
export const contact = contacts.entries[0]

function Impact() {
  const [photographed, audience, ...remaining] = stats.entries
  return (
    <>
      <dl className="numbers" aria-label="Impact">
        <div className="lead-stat">
          <dt>{audience.value}</dt>
          <dd>{audience.description}</dd>
          <svg
            className="echo"
            viewBox="0 0 200 200"
            fill="none"
            aria-hidden="true"
          >
            {Array.from({ length: 14 }, (_, i) => (
              <ellipse
                key={i}
                cx="100"
                cy="100"
                rx={20 + i * 5.9}
                ry="96"
                transform={'rotate(' + (-55 + i * 3) + ' 100 100)'}
              />
            ))}
          </svg>
        </div>
        {[photographed, ...remaining].map((item) => (
          <div className="support-stat" key={item.value}>
            <dt>{item.value}</dt>
            <dd>{item.description}</dd>
          </div>
        ))}
      </dl>
      <section id="brands">
        <header>
          <h2>
            Brands we’ve <span>shot for.</span>
          </h2>
          <p>
            Automotive and corporate campaigns photographed by co-founder Akhil
            Shaik.
          </p>
        </header>
        <ul>
          {clients.entries.map((c) => (
            <li key={c.name}>{c.displayedSourceName}</li>
          ))}
        </ul>
      </section>
    </>
  )
}
function Feature() {
  const root = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.person h3', {
          scrollTrigger: {
            trigger: root.current,
            start: 'top 85%',
            once: true,
          },
          y: 18,
          stagger: 0.15,
          duration: 0.65,
          ease: 'power3.out',
          clearProps: 'transform',
        })
        gsap.from('.person figcaption', {
          scrollTrigger: {
            trigger: root.current,
            start: 'top 85%',
            once: true,
          },
          rotation: 9,
          scale: 0.83,
          stagger: 0.15,
          duration: 0.6,
          clearProps: 'transform',
        })
      })
      return () => mm.revert()
    },
    { scope: root },
  )
  return (
    <section id="founders" ref={root}>
      <header>
        <p>The founders</p>
        <h2>
          Two minds. <span>One engine.</span>
        </h2>
      </header>
      <div className="people">
        {founders.entries.map((p, i) => (
          <article className="person" key={p.name}>
            <figure>
              <div className="portrait-frame">
                <img
                  src={p.asset}
                  alt={p.name + ', co-founder of Hyperdrive X Media'}
                  loading="lazy"
                  width={p.width}
                  height={p.height}
                />
              </div>
              <figcaption aria-hidden="true">{folio(i + 1)}</figcaption>
            </figure>
            <div>
              <h3>{p.name}</h3>
              <p>{p.role}</p>
              <p>{p.bio}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
function Closing() {
  return (
    <section id="enquire">
      <div className="pitch">
        <p>Let’s build your brand</p>
        <h2>
          Ready to go <span>hyperdrive?</span>
        </h2>
        <h3>Start a project</h3>
        <p>Tell us where you want to take your brand. It takes two minutes.</p>
        <div>
          <a href="/enquire/" className="cta">
            Enquire now <Arrow />
          </a>
          <a
            href={contact.whatsapp}
            target="_blank"
            rel="noreferrer"
            className="work-link"
          >
            WhatsApp <Arrow />
          </a>
        </div>
      </div>
      <div className="callout" aria-hidden="true">
        <svg viewBox="0 0 100 90">
          <path d="M89 37 47 7 59 2ZM76 49 2 26 6 44ZM78 62 21 67 24 82Z" />
        </svg>
        <Print name="megaphone" />
      </div>
    </section>
  )
}
export default function Editorial() {
  return (
    <>
      <section id="about">
        <h2>Who we are</h2>
        <p>
          Most brands don’t have a visibility problem. They have a{' '}
          <em>sameness</em> problem.
        </p>
        <div>
          <p>{agency.entries[0].description}</p>
          <p>
            We build brands through <strong>strategy</strong> and{' '}
            <strong>storytelling</strong>, then put them on <em>hyperdrive.</em>
          </p>
        </div>
      </section>
      <Services />
      <Exhibition />
      <Impact />
      <Feature />
      <Process />
      <Closing />
    </>
  )
}
