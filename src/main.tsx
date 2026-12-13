import { lazy, Suspense, useRef, useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import WhatsApp from './WhatsApp'
import { Hero, Arrow } from './Hero'
import './main.css'
import Editorial, { contact } from './Editorial'
const Enquiry = lazy(() => import('./EnquiryPage'))
const enquiry = location.pathname.replace(/\/$/, '') === '/enquire'
if (enquiry) document.title = 'Project enquiry | Hyperdrive X Media'
export const links = [
  ['About', 'about'],
  ['Services', 'services'],
  ['Our work', 'feed'],
  ['Founders', 'founders'],
  ['Process', 'process'],
]
export function Brand() {
  return (
    <a
      className="brand"
      href={enquiry ? '/' : '#top'}
      aria-label="Hyperdrive X Media home"
    >
      <img src="/assets/branding/hxm-mark.svg" width="44" height="44" alt="" />
      <span>
        HYPERDRIVE <small>X MEDIA</small>
      </span>
    </a>
  )
}
function Header() {
  const [open, set] = useState(false),
    toggle = useRef<HTMLButtonElement>(null),
    bar = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => {
      if (!bar.current?.contains(e.target as Node)) set(false)
    }
    const resize = () => {
      if (innerWidth > 860) set(false)
    }
    document.addEventListener('pointerdown', close)
    window.addEventListener('resize', resize)
    return () => {
      document.removeEventListener('pointerdown', close)
      window.removeEventListener('resize', resize)
    }
  }, [open])
  return (
    <header
      className="mast"
      ref={bar}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          set(false)
          toggle.current?.focus()
        }
      }}
    >
      <Brand />
      <button
        ref={toggle}
        className="toggle"
        aria-expanded={open}
        aria-controls="nav"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => set(!open)}
      >
        <span />
        <span />
      </button>
      <nav id="nav" aria-label="Main" className={open ? 'opened' : ''}>
        {links.map(([name, id]) => (
          <a
            key={id}
            href={(enquiry ? '/' : '') + '#' + id}
            onClick={() => set(false)}
          >
            {name}
          </a>
        ))}
      </nav>
      <a className="cta" href={enquiry ? '#project-enquiry' : '/enquire/'}>
        {enquiry ? 'Start brief' : 'Enquire now'} <Arrow />
      </a>
    </header>
  )
}
function App() {
  // Cross-page fragments may be resolved before React has mounted the target.
  useEffect(() => {
    const id = location.hash.slice(1)
    if (!id || enquiry) return
    const target = document.getElementById(id)
    if (!target) return
    const frame = requestAnimationFrame(async () => {
      await document.fonts.ready
      if (location.hash === '#' + id && target.isConnected) {
        target.scrollIntoView({ block: 'start', behavior: 'instant' })
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <div id="top">
      <a className="skip" href="#main-content">
        Skip to content
      </a>
      <Header />
      {enquiry ? (
        <Suspense fallback={<main role="status">Opening the brief…</main>}>
          <Enquiry />
        </Suspense>
      ) : (
        <main id="main-content" tabIndex={-1}>
          <Hero />
          <Editorial />
        </main>
      )}
      <footer>
        <div className="colophon">
          <Brand />
          <a className="work-link" href="/enquire/">
            Enquire now <Arrow />
          </a>
        </div>
        <div className="index-links">
          {links.map(([name, id]) => (
            <a key={id} href={'/#' + id}>
              {name}
            </a>
          ))}
          <a href="/#brands">Brands</a>
          <a href="/#enquire">Contact</a>
        </div>
        <address>
          <a href={'mailto:' + contact.email}>{contact.email}</a>
          <a href={contact.tel}>{contact.phone}</a>
          <a href={contact.instagram} target="_blank" rel="noreferrer">
            Instagram ↗
          </a>
          <a href="https://hyperdrivexmedia.com/">hyperdrivexmedia.com</a>
        </address>
        <div className="credits">
          <small>© 2026 Hyperdrive X Media</small>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>
      <aside aria-label="Contact">
        <WhatsApp />
      </aside>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
