import { getStore } from '@netlify/blobs'
import type { Enquiry } from '../shared/enquiry.ts'
import type { Delivery } from './delivery.ts'

const retryWindow = 23 * 60 * 60 * 1000
const lockDuration = 90000

export type Job = {
  id: string
  fingerprint: string
  received: number
  leaseUntil: number
  sheetAttempted?: boolean
  saved?: boolean
  adminSent?: boolean
  customerSent?: boolean
  failed?: boolean
  answers?: Enquiry
}
export type VersionedJob = { job: Job; version: string }
export type JobStore = {
  read(id: string): Promise<VersionedJob | null>
  write(job: Job, version?: string): Promise<string | null>
  markPending(id: string): Promise<void>
  clearPending(id: string): Promise<void>
  pending(): AsyncIterable<string>
}

export function netlifyStore(): JobStore {
  const store = getStore({ name: 'hxm-enquiry-jobs', consistency: 'strong' })
  return {
    async read(id) {
      const result = await store.getWithMetadata('lead/' + id, { type: 'json' })
      if (!result) return null
      if (!result.etag) throw new Error('Enquiry record is missing its revision')
      return { job: result.data as Job, version: result.etag }
    },
    async write(job, version) {
      const result = await store.setJSON('lead/' + job.id, job, version ? { onlyIfMatch: version } : { onlyIfNew: true })
      return result.modified ? result.etag ?? null : null
    },
    async markPending(id) { await store.set('pending/' + id, '1', { onlyIfNew: true }) },
    async clearPending(id) { await store.delete('pending/' + id) },
    async *pending() {
      for await (const page of store.list({ prefix: 'pending/', paginate: true })) {
        for (const entry of page.blobs) yield entry.key.slice('pending/'.length)
      }
    },
  }
}

export async function deliver(store: JobStore, delivery: Delivery, current: VersionedJob): Promise<'saved' | 'busy' | 'retry' | 'expired'> {
  let { job, version } = current
  if (!job.answers) {
    await store.clearPending(job.id)
    return job.saved ? 'saved' : 'expired'
  }
  if (job.leaseUntil > Date.now()) return job.saved ? 'saved' : 'busy'

  async function checkpoint(change: Partial<Job>) {
    job = { ...job, ...change }
    const nextVersion = await store.write(job, version)
    if (!nextVersion) throw new Error('Enquiry lease lost')
    version = nextVersion
  }

  try {
    await checkpoint({ leaseUntil: Date.now() + lockDuration })
  } catch {
    return 'busy'
  }

  const answers = job.answers
  if (!answers) return 'expired'
  if (Date.now() - job.received >= retryWindow) {
    console.error('Enquiry delivery needs review', { id: job.id, saved: job.saved, admin: job.adminSent, customer: job.customerSent })
    await checkpoint({ failed: true, answers: undefined, leaseUntil: 0 })
    await store.clearPending(job.id)
    return job.saved ? 'saved' : 'expired'
  }

  try {
    if (!job.saved) {
      const reconcile = !!job.sheetAttempted
      await checkpoint({ sheetAttempted: true })
      await delivery.save(job.id, job.received, answers, reconcile)
      await checkpoint({ saved: true })
    }
  } catch {
    console.error('Enquiry Sheets write pending', { id: job.id })
    await checkpoint({ leaseUntil: 0 })
    return 'retry'
  }

  const outcomes = await Promise.allSettled([
    job.adminSent ? Promise.resolve() : delivery.email('admin', job.id, answers),
    job.customerSent ? Promise.resolve() : delivery.email('customer', job.id, answers),
  ])
  const adminSent = outcomes[0].status === 'fulfilled'
  const customerSent = outcomes[1].status === 'fulfilled'
  const complete = adminSent && customerSent
  if (!complete) console.error('Enquiry email pending', { id: job.id, adminSent, customerSent })
  await checkpoint({ adminSent, customerSent, leaseUntil: 0, answers: complete ? undefined : answers })
  if (complete) await store.clearPending(job.id)
  return 'saved'
}

export async function retryPending(store: JobStore, delivery: Delivery) {
  const ids: string[] = []
  for await (const id of store.pending()) ids.push(id)
  if (!ids.length) return

  // Rotate a bounded batch so early provider failures don't block the rest of the queue.
  const batch = 4
  const start = (Math.floor(Date.now() / (5 * 60 * 1000)) * batch) % ids.length
  const work = Array.from({ length: Math.min(batch, ids.length) }, async (_, index) => {
    const id = ids[(start + index) % ids.length]
    const entry = await store.read(id)
    if (entry) await deliver(store, delivery, entry)
    else await store.clearPending(id)
  })
  if ((await Promise.allSettled(work)).some(result => result.status === 'rejected')) {
    console.error('An enquiry retry could not be checkpointed')
  }
}
