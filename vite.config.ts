import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { resolve } from 'node:path'
import agency from './shared/content/agency.json' with { type: 'json' }
import { siteUrl } from './src/contact.ts'

const home = agency.entries[0]
const briefUrl = new URL('enquire/', siteUrl).href
const artwork = new URL('art/sprint.webp', siteUrl).href

function metadata(preview: boolean): Plugin {
  return {
    name: 'hxm-static-metadata',
    transformIndexHtml(_, ctx) {
      const brief = ctx.path.startsWith('/enquire/')
      const canonical = brief ? briefUrl : siteUrl
      const title = brief
        ? 'Project enquiry | Hyperdrive X Media'
        : home.name + ' — ' + home.positioning
      const description = brief
        ? 'Tell Hyperdrive X Media about your brand, content needs and timeline. Review and send your project enquiry on WhatsApp.'
        : home.description
      const alt =
        'A runner crosses a sunlit salt flat in a Hyperdrive X Media campaign study'
      const properties: Record<string, string> = {
        'og:site_name': home.name,
        'og:type': 'website',
        'og:title': title,
        'og:description': description,
        'og:url': canonical,
        'og:image': artwork,
        'og:image:alt': alt,
      }
      const names: Record<string, string> = {
        description,
        robots: preview ? 'noindex, nofollow' : 'index, follow',
        'twitter:card': 'summary_large_image',
        'twitter:title': title,
        'twitter:description': description,
        'twitter:image': artwork,
        'twitter:image:alt': alt,
      }
      return [
        { tag: 'title', children: title },
        { tag: 'link', attrs: { rel: 'canonical', href: canonical } },
        ...Object.entries(properties).map(([property, content]) => ({
          tag: 'meta',
          attrs: { property, content },
        })),
        ...Object.entries(names).map(([name, content]) => ({
          tag: 'meta',
          attrs: { name, content },
        })),
      ].map(tag => ({ ...tag, injectTo: 'head' as const }))
    },
    generateBundle() {
      const pages = [siteUrl, briefUrl]
        .map((url) => '  <url><loc>' + url + '</loc></url>')
        .join('\n')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source:
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          pages +
          '\n</urlset>\n',
      })
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source:
          'User-agent: *\nAllow: /\nSitemap: ' + siteUrl + 'sitemap.xml\n',
      })
    },
  }
}

export default defineConfig(({ command, mode }) => ({
  appType: 'mpa',
  plugins: [react(), metadata(command === 'serve' || mode !== 'production')],
  server: {
    host: '127.0.0.1',
    port: 4177,
    strictPort: true,
    fs: {
      allow: [process.cwd()],
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/.recovery/**',
        '**/.verify/**',
      ],
    },
    watch: { ignored: ['**/.recovery/**', '**/.verify/**'] },
  },
  preview: { host: '127.0.0.1', port: 4277, strictPort: true },
  build: {
    rolldownOptions: {
      input: [resolve('index.html'), resolve('enquire/index.html')],
    },
  },
}))
