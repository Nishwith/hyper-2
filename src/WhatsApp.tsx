import contact from '../shared/content/contact.json'

export default function WhatsApp() {
  return (
    <div className="contact-dock">
      <a
        className="whatsapp pill"
        href={contact.entries[0].whatsapp}
        target="_blank"
        rel="noreferrer"
      >
        <img width="20" height="20" src="/whatsapp.svg" alt="" />
        WhatsApp
      </a>
    </div>
  )
}
