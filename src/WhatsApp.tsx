import { whatsappLink } from './contact'

export default function WhatsApp() {
  return (
    <div className="contact-dock">
      <a
        className="whatsapp pill"
        href={whatsappLink()}
        target="_blank"
        rel="noreferrer"
      >
        <img width="20" height="20" src="/whatsapp.svg" alt="" />
        WhatsApp
      </a>
    </div>
  )
}
