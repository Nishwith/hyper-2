import type { Enquiry } from '../shared/enquiry'

export function projectMessage(data: Enquiry) {
  const contact = [
    '*Contact Details*',
    'Name: ' + data.name,
    'Business / brand: ' + data.brand,
    'Email: ' + data.email,
    'WhatsApp number: ' + data.phone,
    data.instagram && 'Instagram: ' + data.instagram,
    'Industry: ' + data.industry,
  ]
  const project = [
    '*Project Details*',
    'Services:',
    ...data.services.map((service) => '• ' + service),
    data.reels && 'Reels per month: ' + data.reels,
    data.budget && 'Monthly marketing budget: ' + data.budget,
    data.timeline && 'Timeline: ' + data.timeline,
  ]
  return [
    'Hello Hyperdrive X Media,',
    "I'd like to discuss a project with your team.",
    '*PROJECT ENQUIRY*',
    contact.filter(Boolean).join('\n'),
    project.filter(Boolean).join('\n'),
    '*Biggest Challenge*\n' + data.challenge,
    data.extra && '*Additional Details*\n' + data.extra,
    'I agree that Hyperdrive X Media may contact me about this enquiry.',
    'Sent via the Hyperdrive X Media website.',
  ]
    .filter(Boolean)
    .join('\n\n')
}
