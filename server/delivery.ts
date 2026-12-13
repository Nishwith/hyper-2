import { createHash, sign } from 'node:crypto'
import type { Enquiry } from '../shared/enquiry.ts'
import type { LiveConfig } from './config.ts'

export type Delivery = {
  verify(token: string, id: string): Promise<boolean>
  save(id: string, received: number, answers: Enquiry, reconcile: boolean): Promise<void>
  email(kind: 'admin' | 'customer', id: string, answers: Enquiry): Promise<void>
}

const googleTokenUrl = 'https://oauth2.googleapis.com/token'
const googleScope = 'https://www.googleapis.com/auth/spreadsheets'
const tokenCache = new Map<string, { value: string; expires: number }>()

async function responseJson<T>(url: string, service: string, init?: RequestInit) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(5500) })
  if (!response.ok) throw new Error(service + ' returned HTTP ' + response.status)
  return await response.json() as T
}

async function googleToken(config: LiveConfig) {
  const key = config.googleEmail
  const now = Math.floor(Date.now() / 1000)
  const cached = tokenCache.get(key)
  if (cached && cached.expires > now + 60) return cached.value
  const base64 = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const claims = base64({ alg: 'RS256', typ: 'JWT' }) + '.' + base64({
    iss: key, scope: googleScope, aud: googleTokenUrl, iat: now, exp: now + 3600,
  })
  const assertion = claims + '.' + sign('RSA-SHA256', Buffer.from(claims), config.googleKey).toString('base64url')
  const token = await responseJson<{ access_token: string; expires_in: number }>(googleTokenUrl, 'Google OAuth', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  })
  if (!token.access_token) throw new Error('Google OAuth did not return an access token')
  tokenCache.set(key, { value: token.access_token, expires: now + token.expires_in })
  return token.access_token
}

export function createDelivery(config: LiveConfig): Delivery {
  const sheets = 'https://sheets.googleapis.com/v4/spreadsheets/' + encodeURIComponent(config.spreadsheet) + '/values/'
  const tab = "'" + config.sheetTab.replace(/'/g, "''") + "'!"
  return {
    async verify(token, id) {
      const hash = createHash('sha256').update(id).update(token).digest('hex')
      const verificationId = [hash.slice(0, 8), hash.slice(8, 12), '4' + hash.slice(13, 16), 'a' + hash.slice(17, 20), hash.slice(20, 32)].join('-')
      const result = await responseJson<{ success: boolean; hostname?: string; action?: string }>(
        'https://challenges.cloudflare.com/turnstile/v0/siteverify', 'Turnstile', {
          method: 'POST',
          body: new URLSearchParams({ secret: config.turnstileSecret, response: token, idempotency_key: verificationId }),
        })
      return result.success === true && result.hostname === config.origin.hostname && result.action === 'enquiry'
    },

    async save(id, received, answers, reconcile) {
      const headers = { Authorization: 'Bearer ' + await googleToken(config), 'Content-Type': 'application/json' }
      if (reconcile) {
        const result = await responseJson<{ values?: string[][] }>(sheets + encodeURIComponent(tab + 'A:A'), 'Google Sheets lookup', { headers })
        if (result.values?.some(row => row[0] === id)) return
      }
      await responseJson(sheets + encodeURIComponent(tab + 'A:O') + ':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS', 'Google Sheets append', {
        method: 'POST',
        headers,
        body: JSON.stringify({ values: [[
          id, new Date(received).toISOString(), answers.name, answers.brand, answers.phone, answers.email,
          answers.instagram, answers.industry, answers.services.join(', '), answers.challenge, answers.reels,
          answers.budget, answers.timeline, answers.extra, answers.consent,
        ]] }),
      })
    },

    async email(kind, id, answers) {
      const subject = kind === 'admin' ? 'New Hyperdrive X Media enquiry' : 'We received your Hyperdrive X Media enquiry'
      const details = [
        'Name: ' + answers.name, 'Business: ' + answers.brand, 'WhatsApp: ' + answers.phone,
        'Email: ' + answers.email, 'Instagram: ' + answers.instagram, 'Industry: ' + answers.industry,
        'Services: ' + answers.services.join(', '), 'Challenge: ' + answers.challenge,
        'Reels: ' + answers.reels, 'Budget: ' + answers.budget, 'Timeline: ' + answers.timeline,
        'Additional notes: ' + answers.extra,
      ]
      const text = kind === 'admin'
        ? 'New website enquiry\nReference: ' + id + '\n\n' + details.join('\n')
        : 'Hi ' + answers.name + ',\n\nThanks for telling us about ' + answers.brand + '. We’ll review your enquiry and follow up to discuss the right next steps.\n\nYour reference is ' + id + '.\n\nHyperdrive X Media'
      await responseJson('https://api.resend.com/emails', 'Resend ' + kind, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + config.resendKey, 'Content-Type': 'application/json', 'Idempotency-Key': 'enquiry/' + kind + '/' + id },
        body: JSON.stringify({ from: config.from, to: [kind === 'admin' ? config.admin : answers.email], subject, text,
          reply_to: kind === 'admin' ? answers.email : config.admin }),
      })
    },
  }
}
