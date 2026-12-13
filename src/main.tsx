import { mount } from './Shell'
import { Hero } from './Hero'
import Editorial from './Editorial'

mount(
  <main id="main-content" tabIndex={-1}>
    <Hero />
    <Editorial />
  </main>,
)
