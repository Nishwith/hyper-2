export type Environment = Record<string, string | undefined>

export type LiveConfig = {
  origin: URL
  siteKey: string
  turnstileSecret: string
  spreadsheet: string
  sheetTab: string
  googleEmail: string
  googleKey: string
  resendKey: string
  from: string
  admin: string
  whatsapp?: string
}

export function getLiveConfig(env: Environment, production: boolean): LiveConfig | null {
  if (!production || env.ENQUIRY_MODE !== 'live') return null

  function required(key: string) {
    const value = env[key]?.trim()
    if (!value) throw new Error('Missing live setting ' + key)
    return value
  }

  const origin = new URL(required('SITE_ORIGIN'))
  if (origin.protocol !== 'https:' || origin.pathname !== '/' || origin.search || origin.hash || origin.username || origin.password) {
    throw new Error('SITE_ORIGIN must be an HTTPS origin')
  }
  const whatsapp = env.WHATSAPP_NUMBER?.trim()
  if (whatsapp && !/^[1-9]\d{6,14}$/.test(whatsapp)) throw new Error('WHATSAPP_NUMBER must be an international number without +')
  return {
    origin, whatsapp,
    siteKey: required('TURNSTILE_SITE_KEY'),
    turnstileSecret: required('TURNSTILE_SECRET_KEY'),
    spreadsheet: required('GOOGLE_SHEETS_ID'),
    sheetTab: required('GOOGLE_SHEETS_TAB'),
    googleEmail: required('GOOGLE_SERVICE_ACCOUNT_EMAIL'),
    googleKey: required('GOOGLE_PRIVATE_KEY').replace(/\\n/g, '\n'),
    resendKey: required('RESEND_API_KEY'),
    from: required('RESEND_FROM_EMAIL'),
    admin: required('ENQUIRY_ADMIN_EMAIL'),
  }
}
