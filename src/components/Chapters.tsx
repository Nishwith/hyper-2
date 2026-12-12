import { Arrow, Brand, WhatsApp, contact, navigation } from './Chrome'
import { WorkImage } from './WorkImage'
import { StudioObject } from './Objects'
import { SequenceStage, type SequenceStageHandle } from './SequenceStage'
import services from '../../shared/content/services.json'
import stats from '../../shared/content/statistics.json'
import portfolio from '../../shared/content/portfolio.json'
import brands from '../../shared/content/brands.json'
import founders from '../../shared/content/founders.json'
import process from '../../shared/content/process.json'

const frame = (number: number) => String(number + 1).padStart(2, '0')
const processStudies = [null, 0, 1, 5] as const
const NOTEBOOK_SEGMENTS = [{ name: 'notebook', dir: '/assets/cinematic/sequences/notebook', count: 44 }]

export function Chapters({ notebookRef }: { notebookRef?: React.RefObject<SequenceStageHandle | null> }) {
  const strategy = services.entries[0]
  return <>
    {/* Scene 03 — Panel 3 Brand Strategy interactive storyboard notebook showcase */}
    <section id="services" className="notebook-track" aria-labelledby="strategy-title">
      <span id="service-01" className="notebook-waypoint" aria-hidden="true" />
      <div className="notebook-sticky">
        <div className="notebook-stage" aria-hidden="true">
          <SequenceStage
            id="notebook"
            ref={notebookRef}
            segments={NOTEBOOK_SEGMENTS}
            poster="/assets/cinematic/posters/brand-strategy.webp"
            alt="Black leather storyboard notebook opening to reveal hand-drawn conceptual film frames and turning pages"
            mobileFocusX={0.82}
          />
          <div className="notebook-scrim" />
          <div className="notebook-entry-veil" />
        </div>
        <div className="notebook-ui shell">
          <div className="notebook-copy">
            <p className="chapter-index" aria-hidden="true"><span>01</span><i /></p>
            <h2 className="chapter-headline" id="strategy-title">Brand<br />Strategy</h2>
            <p className="chapter-desc">{strategy.description}</p>
          </div>
        </div>
      </div>
    </section>

    <section className="engine section" aria-labelledby="engine-title">
      <div className="shell engine-heading"><p className="kicker">03 / Services</p><h2 className="section-title" id="engine-title">Our creative <em>engine.</em></h2></div>
      <div className="shell engine-layout">
        <nav className="engine-nav" aria-label="Services"><ol>
          {services.entries.map((service, i) => <li key={service.name}><a href={'#service-' + frame(i)} data-service={i} className={i === 1 ? 'is-active' : undefined}><span>{frame(i)}</span>{service.name}</a></li>)}
        </ol></nav>
        <div className="engine-sequence">
          {services.entries.slice(1).map((service, idx) => {
            const i = idx + 1
            return <article id={'service-' + frame(i)} className="service-scene" key={service.name}>
              <div className="service-stage"><div className="stage-frame" aria-hidden="true"><StudioObject kind={i} /></div>
                <div className="service-copy"><h3>{service.name}</h3><p>{service.description}</p></div>
              </div>
            </article>
          })}
        </div>
      </div>
    </section>
    <section className="section audience" aria-labelledby="audience-title">
      <div className="shell"><p className="kicker">04 / Audience</p><h2 className="section-title" id="audience-title">Beyond <em>the frame.</em></h2>
        <div className="audience-graphic" aria-hidden="true">
          <img className="audience-plate" src="/assets/cinematic/studies/reach.webp" width="620" height="414" alt="" loading="lazy" decoding="async" />
        </div>
        <dl className="stats">{stats.entries.map(item => <div key={item.value}><dt>{item.value}</dt><dd>{item.description}</dd></div>)}</dl>
      </div>
    </section>
    <section id="feed" className="gallery section" aria-labelledby="gallery-title">
      <div className="gallery-window">
        <div className="shell"><p className="kicker">05 / Selected work</p><h2 className="section-title" id="gallery-title">The film <em>gallery.</em></h2></div>
        <ol className="filmstrip" aria-label="Published projects">
          {portfolio.entries.map((post, i) => <li key={post.code} className={post.width > post.height ? 'film-frame film-frame--wide' : 'film-frame'}>
            <a href={post.url} rel="noopener noreferrer" target="_blank">
              <span className="portfolio-still"><WorkImage index={i} /></span>
              <span className="film-meta kicker"><span>{frame(i)} / 09</span><time dateTime={post.date}>{post.date}</time></span>
              <span className="film-title">{post.title}</span>
              <span className="film-meta"><span>{post.type === 'reel' ? 'View original reel' : 'View original post'}</span><Arrow /></span>
            </a>
          </li>)}
        </ol>
      </div>
    </section>
    <section className="section brand-wall" aria-labelledby="brands-title">
      <div className="shell"><p className="kicker">06 / Relationships</p><h2 className="section-title" id="brands-title">Trusted <em>brands.</em></h2>
        <ul className="brand-names">{brands.entries.map(({ name }) => <li key={name}>{name}</li>)}</ul>
      </div>
    </section>
    <section className="section founders" id="founders" aria-labelledby="founders-title">
      <div className="shell"><p className="kicker">07 / Founders</p><h2 className="section-title" id="founders-title">Behind <em>the lens.</em></h2>
        <div className="portraits">{founders.entries.map((founder, i) => <article className="founder" key={founder.name}>
          <figure className="portrait"><img src={founder.asset} width={founder.width} height={founder.height} alt={founder.name} loading="lazy" decoding="async" /></figure>
          <p className="kicker">Frame {frame(i)}</p><h3>{founder.name}</h3><p className="role">{founder.role}</p><p>{founder.bio}</p>
        </article>)}</div>
      </div>
    </section>
    <section className="section process" id="process" aria-labelledby="process-title">
      <div className="shell"><p className="kicker">08 / Process</p><h2 className="section-title" id="process-title">How we <em>work.</em></h2>
        <ol className="process-list">{process.entries.map((step, i) => <li className="process-row" key={step.name}>
          <div className="process-image" aria-hidden="true">
            {processStudies[i] === null
              ? <div className="process-lens"><img src="/assets/cinematic/objective.webp" width="1920" height="1024" alt="" loading="lazy" decoding="async" /></div>
              : <StudioObject kind={processStudies[i]!} />}
          </div>
          <div><p className="kicker">{frame(i)} / 04</p><h3>{step.name}</h3><p>{step.description}</p></div>
        </li>)}</ol>
      </div>
    </section>
    <section className="section final-frame" aria-labelledby="final-title">
      <div className="final-rays" aria-hidden="true">{[0,1,2,3].map(i => <i key={i} />)}</div>
      <div className="shell final-copy"><img src="/assets/branding/hxm-mark.svg" width="72" height="72" alt="Hyperdrive X Media"/>
        <h2 className="section-title" id="final-title">Let’s build <em>your brand.</em></h2>
        <div className="hero-actions"><a className="cta" href="/enquire/">Enquire now <Arrow /></a><WhatsApp /></div>
      </div>
    </section>
  </>
}

export function Footer() {
  return <footer className="site-footer"><div className="shell footer-grid">
    <Brand />
    <nav aria-label="Footer">{navigation.map(([label,id]) => <a key={id} href={'/#' + id}>{label}</a>)}</nav>
    <div className="footer-contact"><a href={'mailto:' + contact.email}>{contact.email}</a><a href={contact.tel}>{contact.phone}</a><a href={contact.instagram}>Instagram</a><a href={contact.whatsapp}>WhatsApp</a></div>
    <small>© 2026 Hyperdrive X Media</small>
  </div></footer>
}
