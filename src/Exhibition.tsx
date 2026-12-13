import { useState, useRef, useEffect } from 'react'
import { Arrow } from './Hero'
import projects from '../shared/content/portfolio.json'
import contacts from '../shared/content/contact.json'

const works = projects.entries
const date = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
const crops: Record<string, string> = {
  Deo2n_HEooo: '51%',
  DeEFyBRE3WU: '57%',
  'DdDiY-CSq3-': '55%',
}
export const folio = (n: number) => String(n).padStart(2, '0')

export default function Exhibition() {
  const rail = useRef<HTMLDivElement>(null)
  const [active, select] = useState(0)
  const [edges, setEdges] = useState({ start: true, end: false })
  const stops = useRef<number[]>([])
  useEffect(() => {
    const el = rail.current!
    function measure() {
      const left = (el.firstElementChild as HTMLElement).offsetLeft
      stops.current = Array.from(
        el.children,
        (child) => (child as HTMLElement).offsetLeft - left,
      )
      sync()
    }
    function sync() {
      const x = el.scrollLeft
      const end = x + el.clientWidth >= el.scrollWidth - 2
      const nearest = stops.current.reduce(
        (best, n, i) =>
          Math.abs(n - x) < Math.abs(stops.current[best] - x) ? i : best,
        0,
      )
      select(end ? works.length - 1 : nearest)
      setEdges((prev) =>
        prev.start === x < 2 && prev.end === end ? prev : { start: x < 2, end },
      )
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    measure()
    el.addEventListener('scroll', sync, { passive: true })
    return () => {
      el.removeEventListener('scroll', sync)
      observer.disconnect()
    }
  }, [])
  function move(dir: number) {
    const el = rail.current!,
      x = el.scrollLeft
    const next =
      dir > 0
        ? stops.current.find((n) => n > x + 3)
        : stops.current
            .slice()
            .reverse()
            .find((n) => n < x - 3)
    el.scrollTo({
      left: next ?? (dir > 0 ? el.scrollWidth : 0),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }
  return (
    <section id="feed" aria-labelledby="drops">
      <header>
        <h2 id="drops">
          Latest <span>Drops</span>
          <i>.</i>
        </h2>
        <div className="controls">
          <span className="folio" aria-live="polite">
            {folio(active + 1)} <small>/ {folio(works.length)}</small>
          </span>
          {['Previous work', 'Next work'].map((name, i) => (
            <button
              key={name}
              type="button"
              aria-label={name}
              aria-controls="work-strip"
              disabled={i ? edges.end : edges.start}
              onClick={() => move(i ? 1 : -1)}
            >
              <Arrow angle={i ? 45 : 225} />
            </button>
          ))}
        </div>
      </header>
      <div id="work-strip" className="rail" ref={rail}>
        {works.map((p, i) => (
          <a
            key={p.code}
            data-current={active === i}
            href={p.url}
            onFocus={() => select(i)}
            target="_blank"
            rel="noreferrer"
          >
            <div className="print-info">
              <span>{folio(i + 1)}</span>
              <time dateTime={p.date}>{date.format(new Date(p.date))}</time>
            </div>
            <div className="work-print">
              <img
                src={'/work/' + p.code + '.jpg'}
                width="360"
                height="640"
                alt=""
                style={{ objectPosition: (crops[p.code] || '50%') + ' center' }}
                fetchPriority="low"
                decoding="async"
              />
            </div>
            <strong>
              {p.title}
              <Arrow />
            </strong>
          </a>
        ))}
      </div>
      <div className="archive-end">
        <span aria-hidden="true">
          <i style={{ width: (100 * (active + 1)) / works.length + '%' }} />
        </span>
        <a
          href={contacts.entries[0].instagram}
          target="_blank"
          rel="noreferrer"
        >
          @hyperdrivexmedia <Arrow />
        </a>
      </div>
    </section>
  )
}
