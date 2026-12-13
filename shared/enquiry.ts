export const industries = ['Fitness & Wellness', 'Fashion & Lifestyle', 'Food & Hospitality', 'Real Estate', 'Personal Brand / Creator', 'Business / Startup', 'Education', 'Other']
export const enquiryServices = ['Organic content creation', 'Instagram management', 'Professional video shoots', 'Video editing', 'Personal branding', 'Storytelling & strategy', 'Lead generation', 'Complete social media growth']
export const reelOptions = ['4–8 reels', '8–12 reels', '12–20 reels', '20+ reels', 'Need your recommendation']
export const budgets = ['₹30,000–₹50,000', '₹50,000–₹1 lakh', '₹1 lakh+', 'Open to recommendation']
export const timelines = ['Immediately', 'Within 15 days', 'Within a month', 'Just exploring']

export type Enquiry = {
  name: string
  brand: string
  phone: string
  email: string
  instagram: string
  industry: string
  services: string[]
  challenge: string
  reels: string
  budget: string
  timeline: string
  extra: string
  consent: boolean
}

export const emptyEnquiry: Enquiry = {
  name: '', brand: '', phone: '', email: '', instagram: '', industry: '', services: [],
  challenge: '', reels: '', budget: '', timeline: '', extra: '', consent: false,
}

export const steps = [
  { label: 'Your details', fields: ['name', 'brand', 'phone', 'email', 'instagram', 'industry'] },
  { label: 'What do you need?', fields: ['services', 'challenge', 'reels', 'budget'] },
  { label: 'Next steps', fields: ['timeline', 'extra', 'consent'] },
] as const satisfies { label: string; fields: readonly (keyof Enquiry)[] }[]

export type FieldErrors = Partial<Record<keyof Enquiry, string>>
export type PublicConfig = { mode: 'demo' } | { mode: 'live'; siteKey: string }
export type Receipt = { ok: true; mode: 'demo' | 'live'; id: string; whatsappUrl?: string }

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

function validInstagram(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && ['instagram.com', 'www.instagram.com'].includes(url.hostname) &&
      !url.port && !url.username && !url.password && /^\/[\w.]+\/?$/.test(url.pathname)
  } catch {
    return false
  }
}

export function validateEnquiry(input: unknown): { data: Enquiry; errors: FieldErrors } {
  const raw = input && typeof input === 'object' ? input as Record<string, unknown> : {}
  const rawServices = Array.isArray(raw.services) ? raw.services : []
  const data: Enquiry = {
    name: text(raw.name), brand: text(raw.brand), phone: text(raw.phone), email: text(raw.email),
    instagram: text(raw.instagram), industry: text(raw.industry),
    services: enquiryServices.filter(service => rawServices.includes(service)),
    challenge: text(raw.challenge), reels: text(raw.reels), budget: text(raw.budget),
    timeline: text(raw.timeline), extra: text(raw.extra), consent: raw.consent === true,
  }

  const errors: FieldErrors = {}
  if (!data.name || data.name.length > 100) errors.name = 'Enter your name (up to 100 characters).'
  if (!data.brand || data.brand.length > 120) errors.brand = 'Enter your business or brand name (up to 120 characters).'
  const digits = data.phone.replace(/\D/g, '').length
  if (!/^\+?[\d ().-]+$/.test(data.phone) || digits < 7 || digits > 15 || data.phone.length > 30) errors.phone = 'Enter a valid phone number, including your country code if needed.'
  if (data.email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(data.email)) errors.email = 'Enter a valid email address.'
  if (data.instagram && (data.instagram.length > 300 || !validInstagram(data.instagram))) errors.instagram = 'Enter an Instagram profile link starting with https://.'
  if (!industries.includes(data.industry)) errors.industry = 'Select your industry.'
  if (!data.services.length || rawServices.some(service => typeof service !== 'string' || !enquiryServices.includes(service))) errors.services = 'Choose at least one service from the list.'
  if (!data.challenge) errors.challenge = 'Tell us your biggest challenge.'
  if (data.reels && !reelOptions.includes(data.reels)) errors.reels = 'Select a volume from the list.'
  if (data.budget && !budgets.includes(data.budget)) errors.budget = 'Select a budget from the list.'
  if (data.timeline && !timelines.includes(data.timeline)) errors.timeline = 'Select a timeline from the list.'
  if (data.extra.length > 2000) errors.extra = 'Use 2,000 characters or fewer.'
  if (!data.consent) errors.consent = 'Agree to be contacted about this enquiry.'
  return { data, errors }
}
