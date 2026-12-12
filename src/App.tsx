import { Header, WhatsApp } from './components/Chrome'
import { CinemaHero } from './components/CinemaHero'
import { Chapters, Footer } from './components/Chapters'
import { useStudioMotion } from './components/useStudioMotion'
import { DebugMotionHUD } from './components/DebugMotionHUD'
import { EnquiryPage } from './pages/EnquiryPage'
import './styles/studio.css'
import './styles/chapters.css'
import './styles/enquiry.css'

export function App() {
  const path = location.pathname.replace(/\/$/, '')
  const home = path === ''
  const enquiry = path === '/enquire'
  const { root, reduced, opticsRef, notebookRef } = useStudioMotion(home)
  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <Header />
    {home && <DebugMotionHUD />}
    {home ? <main ref={root} id="main-content" tabIndex={-1} data-motion={reduced ? 'off' : 'on'}>
      <CinemaHero opticsRef={opticsRef} />
      <Chapters notebookRef={notebookRef} />
    </main> : enquiry ? <EnquiryPage /> : <main id="main-content" className="shell section" tabIndex={-1}><h1>Page not found</h1><a href="/">Back to home</a></main>}
    <Footer />
    {!enquiry && <aside aria-label="Quick contact"><WhatsApp floating /></aside>}
  </>
}
