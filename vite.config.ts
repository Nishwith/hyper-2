import { Readable } from 'node:stream'
import type { IncomingMessage, ServerResponse } from 'node:http'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import enquiry from './api/enquiry.ts'
import { developmentPort, previewPort } from './ports.ts'

async function middleware(req: IncomingMessage, res: ServerResponse, next: () => void) {
  if (req.url?.split('?')[0] !== '/api/enquiry') return next()
  try {
    const method = req.method ?? 'GET'
    const headers = new Headers()
    for (let i = 0; i < req.rawHeaders.length; i += 2) {
      headers.append(req.rawHeaders[i], req.rawHeaders[i + 1])
    }
    const url = new URL(req.url, 'http://' + (req.headers.host ?? '127.0.0.1'))
    const body = method === 'POST' ? Readable.toWeb(req) as ReadableStream<Uint8Array> : undefined
    const init: RequestInit & { duplex?: 'half' } = { method, headers, body, ...(body && { duplex: 'half' }) }
    const response = await enquiry.fetch(new Request(url, init))
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(await response.text())
  } catch {
    res.writeHead(500, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify({ message: 'Demo server unavailable.' }))
  }
}

const localEnquiry: Plugin = {
  name: 'hxm-demo-enquiry',
  configureServer(server) { server.middlewares.use(middleware) },
  configurePreviewServer(server) { server.middlewares.use(middleware) },
}

export default defineConfig({
  plugins: [react(), localEnquiry],
  server: { host: '127.0.0.1', port: developmentPort, strictPort: true },
  preview: { host: '127.0.0.1', port: previewPort, strictPort: true },
})
