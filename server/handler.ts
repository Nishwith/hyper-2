import { createHash } from 'node:crypto'
import { validateEnquiry, type PublicConfig, type Receipt } from '../shared/enquiry.ts'
import { getLiveConfig, type Environment } from './config.ts'
import { createDelivery, type Delivery } from './delivery.ts'
import { deliver, netlifyStore, type JobStore } from './jobs.ts'

const idPattern = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i
const bodyLimit = 20_000
const json = (value: unknown, status = 200, headers?: Record<string, string>) =>
  Response.json(value, { status, headers: { 'Cache-Control': 'no-store', ...headers } })

async function readBody(request: Request) {
  const reader = request.body?.getReader()
  if (!reader) throw new SyntaxError('Missing body')
  const decoder = new TextDecoder()
  let length = 0
  let text = ''
  try {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      length += chunk.value.byteLength
      if (length > bodyLimit) throw new RangeError('Large request')
      text += decoder.decode(chunk.value, { stream: true })
    }
    return JSON.parse(text + decoder.decode()) as { enquiry?: unknown; token?: unknown } | null
  } finally {
    if (length > bodyLimit) await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

export function createEnquiryHandler(env: Environment, options: { production?: boolean; store?: JobStore; delivery?: Delivery } = {}) {
  return async function handler(request: Request): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'POST') return json({ message: 'Method not allowed.' }, 405, { Allow: 'GET, POST' })
    try {
      const live = getLiveConfig(env, options.production === true)
      const url = new URL(request.url)
      const currentLive = live && url.origin === live.origin.origin ? live : null
      const config: PublicConfig = currentLive ? { mode: 'live', siteKey: currentLive.siteKey } : { mode: 'demo' }
      if (request.method === 'GET') return json(config)
      if (request.headers.get('origin') && request.headers.get('origin') !== url.origin) return json({ message: 'This request must come from the enquiry page.' }, 403)
      if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') ?? '')) return json({ message: 'Expected a JSON request.' }, 415)
      const id = request.headers.get('Idempotency-Key')?.toLowerCase()
      if (!id || !idPattern.test(id)) return json({ message: 'Your enquiry session expired. Reload the page and try again.' }, 400)
      if (Number(request.headers.get('content-length')) > bodyLimit) return json({ message: 'Your enquiry is too long.' }, 413)

      let envelope: Awaited<ReturnType<typeof readBody>>
      try {
        envelope = await readBody(request)
      } catch (error) {
        if (error instanceof RangeError) return json({ message: 'Your enquiry is too long.' }, 413)
        return json({ message: 'We couldn’t read your enquiry. Please try again.' }, 400)
      }
      const { data, errors } = validateEnquiry(envelope?.enquiry)
      if (Object.keys(errors).length) return json({ message: 'Check the highlighted answers.', errors }, 422)

      const receipt: Receipt = { ok: true, mode: config.mode, id }
      if (!currentLive) return json(receipt)
      if (currentLive.whatsapp) receipt.whatsappUrl = 'https://wa.me/' + currentLive.whatsapp + '?text=' + encodeURIComponent('Hi Hyperdrive X Media, I’d like to follow up on my project enquiry. Reference: ' + id)

      const store = options.store ?? netlifyStore()
      const delivery = options.delivery ?? createDelivery(currentLive)
      const fingerprint = createHash('sha256').update(id).update(JSON.stringify(data)).digest('hex')
      let current = await store.read(id)
      if (!current) {
        const token = envelope?.token
        if (typeof token !== 'string' || !token || token.length > 2048 || !await delivery.verify(token, id)) {
          return json({ message: 'Complete the verification again and resubmit.', code: 'verification' }, 422)
        }
        const job = { id, fingerprint, received: Date.now(), leaseUntil: 0, answers: data }
        const version = await store.write(job)
        current = version ? { job, version } : await store.read(id)
      }
      if (!current) throw new Error('Missing enquiry record')
      if (current.job.fingerprint !== fingerprint) return json({ message: 'This enquiry reference has already been used. Reload before starting a new enquiry.' }, 409)
      if (!current.job.answers) {
        if (current.job.saved) return json(receipt)
        return json({ message: 'We couldn’t confirm this enquiry. Please contact the team using the details on this page.' }, 409)
      }
      await store.markPending(id)
      const result = await deliver(store, delivery, current)
      if (result === 'saved') return json(receipt)
      if (result === 'busy') return json({ message: 'Your enquiry is still processing. Please try again in a moment.', code: 'processing' }, 409, { 'Retry-After': '5' })
      return json({ message: 'We couldn’t confirm your enquiry yet. Please try again in a moment.', code: 'temporary' }, 503)
    } catch {
      console.error('Enquiry request could not complete')
      return json({ message: 'The enquiry service is temporarily unavailable. Please try again.', code: 'temporary' }, 503)
    }
  }
}
