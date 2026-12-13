import assert from 'node:assert/strict'
import { generateKeyPairSync, randomUUID } from 'node:crypto'
import test from 'node:test'
import { emptyEnquiry } from '../shared/enquiry.ts'
import { createEnquiryHandler } from '../server/handler.ts'
import { deliver, retryPending, type Job, type JobStore, type VersionedJob } from '../server/jobs.ts'
import { createDelivery, type Delivery } from '../server/delivery.ts'
import { getLiveConfig } from '../server/config.ts'

const data = { ...emptyEnquiry, name: 'Demo Visitor', brand: 'Example Studio', phone: '+1 202 555 0149', email: 'demo@example.invalid', industry: 'Business / Startup', services: ['Personal branding'], challenge: 'A demo challenge.', consent: true }
const domain = 'https://hxm.example.invalid'
const env = {
  ENQUIRY_MODE: 'live', SITE_ORIGIN: domain, TURNSTILE_SITE_KEY: 'public', TURNSTILE_SECRET_KEY: 'mock',
  GOOGLE_SHEETS_ID: 'mock', GOOGLE_SHEETS_TAB: 'Leads', GOOGLE_SERVICE_ACCOUNT_EMAIL: 'mock',
  GOOGLE_PRIVATE_KEY: 'mock', RESEND_API_KEY: 'mock', RESEND_FROM_EMAIL: 'sender@example.invalid',
  ENQUIRY_ADMIN_EMAIL: 'admin@example.invalid', WHATSAPP_NUMBER: '12025550149',
}

function request(id = randomUUID(), enquiry: unknown = data, token = 'test-token', url = domain, origin = url) {
  return new Request(url + '/api/enquiry', {
    method: 'POST', headers: { 'content-type': 'application/json', 'Idempotency-Key': id, origin },
    body: JSON.stringify({ enquiry, token }),
  })
}

function setup() {
  const records = new Map<string, VersionedJob>()
  const queue = new Set<string>()
  let version = 0
  const store: JobStore = {
    async read(id) { return structuredClone(records.get(id) ?? null) },
    async write(job: Job, expected?: string) {
      if (records.get(job.id)?.version !== expected) return null
      const key = String(++version)
      records.set(job.id, { job: structuredClone(job), version: key })
      return key
    },
    async markPending(id) { queue.add(id) },
    async clearPending(id) { queue.delete(id) },
    async *pending() { yield* queue },
  }
  const calls: string[] = []
  const delivery: Delivery = {
    async verify(token) { calls.push('verify'); return token === 'test-token' },
    async save(_id, _date, _answers, reconcile) { calls.push(reconcile ? 'reconcile' : 'save') },
    async email(kind) { calls.push(kind) },
  }
  return { store, delivery, calls, queue }
}

test('demo does not call external services even when live credentials are configured', async () => {
  const { store, delivery, calls, queue } = setup()
  const handler = createEnquiryHandler(env, { store, delivery })
  const id = randomUUID()
  assert.deepEqual(await (await handler(request(id))).json(), { ok: true, mode: 'demo', id })
  assert.deepEqual(await (await handler(request(id))).json(), { ok: true, mode: 'demo', id })
  assert.deepEqual(calls, [])
  assert.equal(queue.size, 0)
})

test('a production alias and a request with a foreign origin cannot reach integrations', async () => {
  const { store, delivery, calls } = setup()
  const handler = createEnquiryHandler(env, { production: true, store, delivery })
  assert.equal((await (await handler(request(undefined, data, 'test-token', 'https://preview.example.invalid'))).json()).mode, 'demo')
  assert.equal((await handler(request(undefined, data, 'test-token', domain, 'https://other.example.invalid'))).status, 403)
  assert.deepEqual(calls, [])
})

test('shared validation and request guards reject malformed or excessive inputs', async () => {
  const handler = createEnquiryHandler({})
  const invalid = await handler(request(undefined, { ...data, email: 'wrong', services: [], consent: false }))
  assert.equal(invalid.status, 422)
  assert.deepEqual(Object.keys((await invalid.json()).errors), ['email', 'services', 'consent'])
  assert.equal((await handler(request(undefined, { ...data, extra: 'x'.repeat(21000) }))).status, 413)
  assert.equal((await handler(new Request(domain, { method: 'DELETE' }))).status, 405)
})

test('live requires verification, saves once, emails both recipients and replays its receipt', async () => {
  const { store, delivery, calls, queue } = setup()
  const handler = createEnquiryHandler(env, { production: true, store, delivery })
  assert.deepEqual(await (await handler(new Request(domain))).json(), { mode: 'live', siteKey: 'public' })
  assert.equal((await handler(request(undefined, data, 'unverified'))).status, 422)
  assert.deepEqual(calls, ['verify'])
  const id = randomUUID()
  const result = await (await handler(request(id))).json()
  assert.equal(result.mode, 'live')
  assert.match(result.whatsappUrl, /^https:\/\/wa\.me\/12025550149\?text=/)
  assert.doesNotMatch(result.whatsappUrl, /Visitor|example\.invalid/)
  assert.deepEqual(await (await handler(request(id, data, ''))).json(), result)
  assert.equal((await handler(request(id, { ...data, name: 'Another Visitor' }))).status, 409)
  assert.deepEqual(calls, ['verify', 'verify', 'save', 'admin', 'customer'])
  assert.equal((await store.read(id))?.job.answers, undefined)
  assert.equal(queue.size, 0)
})

test('concurrent replays share a single writer and notification attempt', async () => {
  const { store, delivery, calls } = setup()
  const handler = createEnquiryHandler(env, { production: true, store, delivery })
  const id = randomUUID()
  const responses = await Promise.all([handler(request(id)), handler(request(id)), handler(request(id))])
  assert.ok(responses.some(response => response.ok))
  assert.ok(responses.every(response => [200, 409].includes(response.status)))
  assert.equal(calls.filter(call => call === 'save').length, 1)
  assert.equal(calls.filter(call => call === 'admin').length, 1)
  assert.equal(calls.filter(call => call === 'customer').length, 1)
})

test('scheduled recovery reconciles an ambiguous sheet write and retries only the unsent email', async () => {
  const { store, delivery, calls, queue } = setup()
  const handler = createEnquiryHandler(env, { production: true, store, delivery })
  const id = randomUUID()
  const save = delivery.save
  const email = delivery.email
  let appended = false
  delivery.save = async (...args) => {
    await save(...args)
    if (!appended) { appended = true; throw new Error('Simulated timeout after provider saved') }
    assert.equal(args[3], true)
  }
  delivery.email = async (kind, ...args) => {
    if (kind === 'customer' && !calls.includes('customer unavailable')) {
      calls.push('customer unavailable')
      throw new Error('Simulated failure')
    }
    await email(kind, ...args)
  }
  assert.equal((await handler(request(id))).status, 503)
  assert.equal(queue.size, 1)
  await retryPending(store, delivery)
  assert.equal((await store.read(id))?.job.saved, true)
  assert.equal(queue.size, 1)
  await retryPending(store, delivery)
  assert.deepEqual(calls, ['verify', 'save', 'reconcile', 'admin', 'customer unavailable', 'customer'])
  assert.equal(queue.size, 0)
  assert.equal((await handler(request(id, data, ''))).status, 200)
})

test('expired jobs clear personal data without reusing expired provider idempotency', async () => {
  const { store, delivery, calls } = setup()
  const id = randomUUID()
  await store.write({
    id, fingerprint: 'test', received: Date.now() - 24 * 60 * 60 * 1000,
    leaseUntil: 0, saved: true, answers: data,
  })
  const current = await store.read(id)
  assert.ok(current)
  assert.equal(await deliver(store, delivery, current), 'saved')
  assert.deepEqual(calls, [])
  assert.equal((await store.read(id))?.job.answers, undefined)
})

test('provider adapters verify origin, append raw values and use separate mail keys', async context => {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } })
  const config = getLiveConfig({ ...env, GOOGLE_PRIVATE_KEY: privateKey }, true)
  assert.ok(config)
  const mail: string[] = []
  const verificationRequests: string[] = []
  const id = randomUUID()
  const date = Date.now()
  let appended = 0
  context.mock.method(globalThis, 'fetch', async (input: string, init: RequestInit) => {
    const url = new URL(input)
    if (url.hostname === 'challenges.cloudflare.com') {
      const body = init.body as URLSearchParams
      verificationRequests.push(body.get('idempotency_key') ?? '')
      return Response.json({ success: true, hostname: body.get('response') === 'wrong-host' ? 'foreign.example.invalid' : config.origin.hostname, action: 'enquiry' })
    }
    if (url.hostname === 'oauth2.googleapis.com') {
      const assertion = (init.body as URLSearchParams).get('assertion')
      assert.equal(assertion?.split('.').length, 3)
      return Response.json({ access_token: 'fake-token', expires_in: 3600 })
    }
    if (url.hostname === 'sheets.googleapis.com') {
      assert.equal(new Headers(init.headers).get('authorization'), 'Bearer fake-token')
      if (init.method === 'POST') {
        assert.equal(url.searchParams.get('valueInputOption'), 'RAW')
        const row = JSON.parse(String(init.body)).values[0]
        assert.equal(row[0], id)
        assert.equal(row[9], '=1+1')
        appended++
        return Response.json({ updates: { updatedRows: 1 } })
      }
      return Response.json({ values: [[id]] })
    }
    assert.equal(url.hostname, 'api.resend.com')
    mail.push(new Headers(init.headers).get('idempotency-key') ?? '')
    return Response.json({ id: 'fake-mail-id' })
  })
  const delivery = createDelivery(config)
  assert.equal(await delivery.verify('valid', id), true)
  assert.equal(await delivery.verify('wrong-host', id), false)
  assert.notEqual(verificationRequests[0], verificationRequests[1])
  await delivery.save(id, date, { ...data, challenge: '=1+1' }, false)
  await delivery.save(id, date, { ...data, challenge: '=1+1' }, true)
  assert.equal(appended, 1)
  await delivery.email('admin', id, data)
  await delivery.email('customer', id, data)
  assert.deepEqual(mail, ['enquiry/admin/' + id, 'enquiry/customer/' + id])
})
