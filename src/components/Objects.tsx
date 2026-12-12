export function Iris() {
  return <svg viewBox="0 0 220 220" aria-hidden="true">
    <circle cx="110" cy="110" r="104" fill="#1b1d26" stroke="#858399" />
    {Array.from({length: 8}, (_, i) => <path className="iris-blade" key={i} transform={'rotate(' + i * 45 + ' 110 110)'} d="M110 6 A104 104 0 0 1 209 80 L141 127 90 98Z" fill={i % 2 ? '#3a3e53' : '#272936'} stroke="#65677b" strokeWidth=".8" />)}
    <path d="M110 79 132 87 141 110 132 132 110 141 88 132 79 110 88 88Z" fill="#08090c"/>
    <circle cx="110" cy="110" r="101" fill="none" stroke="#a0a4c5" strokeOpacity=".55" />
  </svg>
}

export function Optics() {
  return <div className="optics" aria-hidden="true"><div className="optic optic-back"/><div className="optic optic-glass"/><div className="optic optic-iris"><Iris /></div><div className="optic optic-rim"/></div>
}

const studies = ['planning', 'camera', 'storyboard', 'identity', 'schedule', 'reach'] as const

export function StudioObject({ kind }: { kind: number }) {
  const slug = studies[kind] ?? studies[0]
  return <div className="studio-object production-study" aria-hidden="true">
    <div className="study-aperture">
      <img className="study-plate" src={`/assets/cinematic/studies/${slug}.webp`} width="620" height="414" alt="" loading="lazy" decoding="async" />
      <div className="study-rim" />
    </div>
    <span className="study-corner tl" />
    <span className="study-corner br" />
  </div>
}
