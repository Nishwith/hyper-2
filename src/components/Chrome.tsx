import { useEffect, useRef, useState } from 'react'
import contacts from '../../shared/content/contact.json'

export const contact = contacts.entries[0]
export const navigation = [['Studio', 'about'], ['Services', 'services'], ['Work', 'feed'], ['Founders', 'founders'], ['Process', 'process']] as const

export function Arrow({ diagonal = true }: { diagonal?: boolean }) {
  return <svg className="arrow-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={diagonal ? undefined : { transform: 'rotate(45deg)' }}><path d="M5 19 19 5M6 5h13v13" stroke="currentColor" strokeWidth="1.65" /></svg>
}

export function Brand() {
  return <a className="brand" href="/"><img src="/assets/branding/hxm-mark.svg" width="34" height="34" alt="" /><span><strong>HYPERDRIVE X MEDIA</strong><span className="sr-only"> home</span></span></a>
}

export function Header() {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const header = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!open) return
    const wide = matchMedia('(min-width: 761px)')
    const close = () => setOpen(false)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { close(); toggle.current?.focus() }
    }
    document.documentElement.classList.add('menu-open')
    wide.addEventListener('change', close)
    document.addEventListener('keydown', onKey)
    return () => {
      wide.removeEventListener('change', close)
      document.removeEventListener('keydown', onKey)
      document.documentElement.classList.remove('menu-open')
    }
  }, [open])
  return <header className="mast" ref={header} onBlur={e => { if (open && !e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
    <div className="mast-inner"><Brand />
    <div className="mast-actions">
      <nav id="site-nav" aria-label="Main navigation" className={open ? 'nav open' : 'nav'}>{navigation.map(([label, id]) => <a key={id} href={'/#' + id} onClick={() => setOpen(false)}>{label}</a>)}</nav>
      <a className="mast-enquire" href="/enquire/">Enquire now</a>
      <button ref={toggle} type="button" className="menu-button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}><i /><i /></button>
    </div></div>
  </header>
}

export function WhatsApp({ floating = false }: { floating?: boolean }) {
  const link = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    if (!floating || !link.current) return
    const button = link.current
    let pending = 0
    const measure = () => {
      pending = 0
      const box = button.getBoundingClientRect()
      const points = [box.left + 2, (box.left + box.right) / 2, box.right - 2]
      const rows = [box.top + 2, (box.top + box.bottom) / 2, box.bottom - 2]
      const covered = points.some(x => rows.some(y => document.elementsFromPoint(x,y)
        .some(target => target !== button && !button.contains(target) && target.closest('a,button,input,select,textarea,dd,li,p,h1,h2,h3,.film-title'))))
      button.toggleAttribute('data-covered', covered && document.activeElement !== button)
    }
    const queue = () => { if (!pending) pending = requestAnimationFrame(measure) }
    measure()
    window.addEventListener('scroll', queue, {passive:true})
    window.addEventListener('resize', queue)
    button.addEventListener('blur', queue)
    return () => {
      cancelAnimationFrame(pending)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
      button.removeEventListener('blur', queue)
    }
  }, [floating])
  return <a ref={link} href={contact.whatsapp} className={floating ? 'whatsapp-float' : 'inline-wa'} target="_blank" rel="noopener noreferrer" aria-label="Chat with Hyperdrive X Media on WhatsApp"><img src="/assets/ui/whatsapp.svg" width="18" height="18" alt="" />WhatsApp</a>
}
