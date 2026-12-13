import { useRef } from 'react'
import services from '../shared/content/services.json'
import { Print } from './Hero'
import { useAssemblies } from './motion'
import './services.css'

function Caption({ index }: { index: number }) {
  const { name, description } = services.entries[index]
  const words = name.split(' ')
  const last = words.pop()
  return (
    <div className="caption">
      <span className="index">0{index + 1} / 06</span>
      <h3>
        {words.join(' ')} <em>{last}</em>
      </h3>
      <p>{description}</p>
    </div>
  )
}
function Relay() {
  return (
    <div
      className="relay"
      role="img"
      aria-label="Concept study showing one whale photograph on a billboard, street display, tram, station banner and phone"
    >
      <svg viewBox="0 0 700 440" fill="none" aria-hidden="true">
        {Array.from({ length: 13 }, (_, i) => (
          <path
            key={i}
            pathLength="1"
            d={
              'M 0 220 C 380 220 310 ' + (16 + i * 34) + ' 700 ' + (16 + i * 34)
            }
          />
        ))}
      </svg>
      {['ocean', 'station', 'tram', 'billboard', 'street', 'phone'].map(
        (name, i) => (
          <Print key={i} name={'reach-' + name} />
        ),
      )}
    </div>
  )
}
export default function Services() {
  const root = useRef<HTMLElement>(null)
  useAssemblies(root)
  return (
    <section id="services" ref={root} aria-labelledby="disciplines">
      <header className="directory">
        <div>
          <h2 id="disciplines">
            What we <em>do.</em>
          </h2>
          <p>Six disciplines, one team. Pick one or plug us in end to end.</p>
        </div>
        <p>
          Concept studies <span aria-hidden="true">↓</span>
        </p>
      </header>
      <article id="brand-strategy" className="strategy">
        <Caption index={0} />
        <figure
          className="board"
          role="img"
          aria-label="Visual identity study with geometric sketches, fabric swatches and an embossed paper box"
        >
          <Print name="identity" />
          <div className="specimen">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <path
                fill="currentColor"
                d="M50 100H0A100 100 0 0 1 50 13.4V25A88 88 0 0 0 12 100H24A76 76 0 0 1 50 42V58A64 64 0 0 0 36 100H50Z"
              />
              <path fill="#f7c236" d="M50 0a50 50 0 0 1 0 100Z" />
            </svg>
          </div>
          <div className="palette">
            <i />
            <i />
            <i />
          </div>
          <span className="annotation">
            <svg
              viewBox="0 0 160 32"
              fill="none"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                d="M8 30V2h28v28zM22 0v32M6 16h32M59 30V2h28v28zM73 0v32M57 16h32"
                opacity=".45"
              />
              <circle cx="22" cy="16" r="14" />
              <path d="M59 30A28 28 0 0 1 87 2M59 30A18 18 0 0 1 77 12M73 2a14 14 0 0 1 0 28Z" />
              <path
                strokeWidth="2"
                d="M122 30a28 28 0 0 1 14-24m-8 24a22 22 0 0 1 8-17m-2 17a16 16 0 0 1 2-8"
              />
              <path d="M136 2a14 14 0 0 1 0 28Z" fill="currentColor" />
            </svg>
          </span>
        </figure>
      </article>
      <article className="production" id="creative-production">
        <Caption index={1} />
        <figure
          className="cinema"
          role="img"
          aria-label="Storyboard and finished frame of a sprinter at sunset"
        >
          <Print name="sprint" />
          <div className="guide">
            <i />
            <i />
            <i />
            <i />
          </div>
          <Print className="pencil" name="boards" />
          <span aria-hidden="true">04 &nbsp; / &nbsp; Final frame</span>
        </figure>
        <div className="cuts" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
      </article>
      <article className="story" id="brand-storytelling">
        <Print
          className="potter"
          name="clay-portrait"
          alt="A ceramicist shaping clay at her wheel in a sunlit workshop"
        />
        <Caption index={2} />
        <figure className="hands">
          <Print
            name="clay-hands"
            alt="The ceramicist’s hands shaping the rim of a terracotta pot"
          />
          <figcaption>In her hands</figcaption>
        </figure>
      </article>
      <article className="personal" id="personal-branding">
        <div
          className="cover"
          role="img"
          aria-label="Illustrative artist identity built around a studio portrait"
        >
          <Print name="profile" />
          <span aria-hidden="true">Solo</span>
          <b aria-hidden="true">SIDE A</b>
        </div>
        <Caption index={3} />
      </article>
      <article className="social" id="social-media-strategy">
        <Caption index={4} />
        <figure
          className="formats"
          role="img"
          aria-label="Headphone campaign concept with a vertical listening portrait, square product photograph and wide sound wave detail"
        >
          <div className="vertical">
            <Print name="sound-portrait" />
          </div>
          <div className="square">
            <Print name="sound-square" />
          </div>
          <div className="banner">
            <Print name="sound-wave" />
          </div>
        </figure>
      </article>
      <article className="growth" id="digital-growth">
        <Relay />
        <Caption index={5} />
      </article>
    </section>
  )
}
