import contacts from '../shared/content/contact.json' with { type: 'json' }

export const siteUrl = contacts.url
const business = contacts.entries[0]
const number = business.phone.replace(/\D/g, '')
export const contact = { ...business, tel: 'tel:+' + number }

export function whatsappLink(message = business.greeting) {
  // A pasted string can end in half a surrogate pair. Keep valid emoji intact.
  const safe = message.replace(/[\uD800-\uDFFF]/gu, '\uFFFD')
  return 'https://wa.me/' + number + '?text=' + encodeURIComponent(safe)
}
