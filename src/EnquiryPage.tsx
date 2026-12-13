import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import {
  budgets,
  emptyEnquiry,
  enquiryServices,
  industries,
  reelOptions,
  steps,
  timelines,
  validateEnquiry,
  type Enquiry,
  type FieldErrors,
} from '../shared/enquiry'
import { whatsappLink } from './contact'
import { projectMessage } from './projectMessage'
import './brief.css'

type StringField = Exclude<keyof Enquiry, 'services' | 'consent'>

export default function EnquiryPage() {
  return (
    <main
      onFocus={(event) => {
        const field = event.target
        if (
          !field.matches(
            'input,textarea,select,button:focus-visible,summary:focus-visible',
          )
        )
          return
        const rect = field.getBoundingClientRect()
        if (rect.bottom > innerHeight - 76 || rect.top < 0)
          field.scrollIntoView({ block: 'center', behavior: 'instant' })
      }}
      className="brief-layout"
      id="main-content"
      tabIndex={-1}
    >
      <header className="brief-intro">
        <p className="brief-label">PROJECT ENQUIRY</p>
        <h1>
          Start with <br />
          <em>an idea.</em>
        </h1>
        <p>
          Tell us about your brand, the work you have in mind and the audience
          you want to reach.
        </p>
        <figure>
          <img
            alt="Pencil storyboard for a running campaign"
            src="/art/boards.webp"
            width="720"
            height="480"
            loading="lazy"
          />
        </figure>
        <details className="brief-disciplines">
          <summary>What can I enquire about?</summary>
          <dl>
            <dt>Content Creation</dt>
            <dd>Professional shoots, reels &amp; edits</dd>
            <dt>Instagram Management</dt>
            <dd>Strategy, consistency &amp; community</dd>
            <dt>Personal Branding</dt>
            <dd>Build a recognisable identity</dd>
            <dt>Lead Generation</dt>
            <dd>Turn content into conversations</dd>
          </dl>
        </details>
      </header>
      <EnquiryForm />
    </main>
  )
}

function EnquiryForm() {
  const [answers, setAnswers] = useState<Enquiry>(emptyEnquiry)
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [draft, setDraft] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const manualCopy = useRef<HTMLTextAreaElement>(null)
  const [focusField, setFocusField] = useState<keyof Enquiry>()
  const form = useRef<HTMLFormElement>(null)
  const title = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (focusField) {
      const input = form.current?.querySelector<HTMLElement>(
        '[name="' + focusField + '"]',
      )
      input?.focus()
      setFocusField(undefined)
    }
  }, [focusField, step])

  function clearDraft() {
    setDraft('')
    setCopyStatus('')
  }

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(draft)
      setCopyStatus('Enquiry copied. Paste it into your WhatsApp chat.')
    } catch {
      manualCopy.current?.focus()
      manualCopy.current?.select()
      setCopyStatus(
        'Select and copy the message below, then paste it into WhatsApp.',
      )
    }
  }

  const change = <K extends keyof Enquiry>(field: K, value: Enquiry[K]) => {
    setAnswers((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    clearDraft()
  }

  function goTo(index: number) {
    setStep(index)
    clearDraft()
    requestAnimationFrame(() => title.current?.focus())
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { data, errors: allErrors } = validateEnquiry(answers)
    const stepFields: readonly (keyof Enquiry)[] = steps[step].fields
    const currentErrors = Object.fromEntries(
      Object.entries(allErrors).filter(([field]) =>
        stepFields.includes(field as keyof Enquiry),
      ),
    ) as FieldErrors
    const first = Object.keys(currentErrors)[0] as keyof Enquiry | undefined
    setErrors(currentErrors)
    if (first) return setFocusField(first)
    if (step < steps.length - 1) return goTo(step + 1)
    const allFirst = Object.keys(allErrors)[0] as keyof Enquiry | undefined
    if (allFirst) {
      setErrors(allErrors)
      setStep(
        steps.findIndex((item) =>
          (item.fields as readonly string[]).includes(allFirst),
        ),
      )
      return setFocusField(allFirst)
    }

    const message = projectMessage(data)
    setDraft(message)
    setCopyStatus('')
    // Keep the handoff inside the user gesture. A new tab does not confirm delivery.
    try {
      window.open(whatsappLink(message), '_blank', 'noopener,noreferrer')
    } catch {
      setCopyStatus('WhatsApp could not open. Copy your enquiry below.')
    }
  }

  function field(
    name: keyof Enquiry,
    label: string,
    render: (describedBy?: string) => ReactNode,
    full = false,
  ) {
    const error = errors[name]
    return (
      <div className={full ? 'field full' : 'field'}>
        <label htmlFor={name}>{label}</label>
        {render(error ? name + '-error' : undefined)}
        {error && (
          <p className="field-error" id={name + '-error'}>
            {error}
          </p>
        )}
      </div>
    )
  }

  function input(
    name: StringField,
    label: string,
    placeholder: string,
    maxLength: number,
    type = 'text',
    autoComplete?: string,
  ) {
    return field(name, label, (describedBy) => (
      <input
        id={name}
        name={name}
        value={answers[name]}
        onChange={(event) => change(name, event.target.value)}
        type={type}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete={autoComplete}
        required={label.endsWith('*')}
        aria-invalid={!!errors[name]}
        aria-describedby={describedBy}
      />
    ))
  }

  function select(
    name: StringField,
    label: string,
    hint: string,
    options: string[],
  ) {
    return field(name, label, (describedBy) => (
      <select
        id={name}
        name={name}
        value={answers[name]}
        onChange={(event) => change(name, event.target.value)}
        required={label.endsWith('*')}
        aria-invalid={!!errors[name]}
        aria-describedby={describedBy}
      >
        <option value="" disabled={label.endsWith('*')}>
          {hint}
        </option>
        {options.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
    ))
  }

  function textarea(
    name: StringField,
    label: string,
    placeholder: string,
    maxLength?: number,
  ) {
    return field(
      name,
      label,
      (describedBy) => (
        <textarea
          id={name}
          name={name}
          rows={3}
          value={answers[name]}
          onChange={(event) => change(name, event.target.value)}
          maxLength={maxLength}
          placeholder={placeholder}
          required={label.endsWith('*')}
          aria-invalid={!!errors[name]}
          aria-describedby={describedBy}
        />
      ),
      true,
    )
  }

  return (
    <section
      className="form-panel"
      id="project-enquiry"
      aria-label="Project enquiry"
      tabIndex={-1}
    >
      <div className="form-meta">
        <p className="form-kicker">Project enquiry</p>
        <p>About 2 minutes</p>
      </div>
      <p className="handoff-note">
        You’ll review and send your enquiry in WhatsApp.
      </p>
      <ol className="form-progress" aria-label="Enquiry progress">
        {steps.map((item, index) => (
          <li
            key={item.label}
            className={index <= step ? 'reached' : ''}
            aria-current={index === step ? 'step' : undefined}
          >
            <span className="sr-only">{'Step ' + (index + 1) + ' '}</span>
            {item.label}
          </li>
        ))}
      </ol>
      <form ref={form} className="enquiry-form" onSubmit={submit} noValidate>
        <h2 className="step-heading" ref={title} tabIndex={-1}>
          {steps[step].label}
          <span>
            Step {step + 1} of {steps.length}
          </span>
        </h2>
        <fieldset className="form-grid" aria-label={steps[step].label}>
          {step === 0 && (
            <>
              {input('name', 'Your name *', 'Full name', 100, 'text', 'name')}
              {input(
                'brand',
                'Business / brand name *',
                'Your brand name',
                120,
                'text',
                'organization',
              )}
              {input(
                'phone',
                'WhatsApp number *',
                '+91 98765 43210',
                30,
                'tel',
                'tel',
              )}
              {input(
                'email',
                'Email address *',
                'you@company.com',
                254,
                'email',
                'email',
              )}
              {input(
                'instagram',
                'Instagram profile link',
                'https://instagram.com/yourbrand',
                300,
                'url',
              )}
              {select(
                'industry',
                'What industry are you in? *',
                'Select your industry',
                industries,
              )}
            </>
          )}
          {step === 1 && (
            <>
              <fieldset
                className="choice-group full"
                aria-describedby={
                  'service-help' + (errors.services ? ' services-error' : '')
                }
              >
                <legend>Which services are you interested in? *</legend>
                <p className="field-help" id="service-help">
                  Choose all that apply.
                </p>
                <div className="choices">
                  {enquiryServices.map((service) => (
                    <label className="choice" key={service}>
                      <input
                        name="services"
                        type="checkbox"
                        checked={answers.services.includes(service)}
                        onChange={(event) =>
                          change(
                            'services',
                            event.target.checked
                              ? [...answers.services, service]
                              : answers.services.filter(
                                  (item) => item !== service,
                                ),
                          )
                        }
                      />
                      <span>{service}</span>
                    </label>
                  ))}
                </div>
                {errors.services && (
                  <p className="field-error" id="services-error">
                    {errors.services}
                  </p>
                )}
              </fieldset>
              {textarea(
                'challenge',
                'What’s your biggest challenge right now? *',
                'For example: inconsistent content, low reach, not getting enquiries…',
              )}
              {select(
                'reels',
                'Ideal reels per month',
                'Select volume',
                reelOptions,
              )}
              {select(
                'budget',
                'Monthly marketing budget',
                'Select budget',
                budgets,
              )}
            </>
          )}
          {step === 2 && (
            <>
              <fieldset className="choice-group full">
                <legend>When are you planning to start?</legend>
                <div className="choices">
                  {timelines.map((timeline) => (
                    <label className="choice" key={timeline}>
                      <input
                        name="timeline"
                        type="radio"
                        value={timeline}
                        checked={answers.timeline === timeline}
                        onChange={() => change('timeline', timeline)}
                      />
                      <span>{timeline}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {textarea(
                'extra',
                'Anything else we should know? (Optional)',
                'Share your vision, goals, launch date or references…',
                2000,
              )}
              <div className="full">
                <label className="consent">
                  <input
                    name="consent"
                    type="checkbox"
                    checked={answers.consent}
                    required
                    aria-invalid={!!errors.consent}
                    aria-describedby={
                      errors.consent ? 'consent-error' : undefined
                    }
                    onChange={(event) =>
                      change('consent', event.target.checked)
                    }
                  />
                  <span>
                    I agree that HyperdriveX Media may contact me about this
                    enquiry. *
                  </span>
                </label>
                {errors.consent && (
                  <p className="field-error" id="consent-error">
                    {errors.consent}
                  </p>
                )}
              </div>
            </>
          )}
        </fieldset>
        {step === 2 && (
          <p className="form-privacy" id="whatsapp-notice">
            Continuing shares your answers with WhatsApp in a link that may
            appear in your browser history. Review your message and press{' '}
            <strong>Send</strong> in WhatsApp to complete your enquiry.
          </p>
        )}
        <div className="form-actions">
          {step > 0 && (
            <button
              type="button"
              className="button ghost"
              onClick={() => goTo(step - 1)}
            >
              Back
            </button>
          )}
          <button
            className="button"
            type="submit"
            aria-describedby={step === 2 ? 'whatsapp-notice' : undefined}
          >
            {step < steps.length - 1 ? 'Next' : 'Send enquiry on WhatsApp'}
          </button>
        </div>
        {draft && (
          <div
            className="handoff-note"
            role="region"
            aria-label="WhatsApp message"
          >
            <p role="status">
              Your enquiry is ready. If WhatsApp didn’t open, try again or copy
              your message.
            </p>
            <button
              className="inline-button"
              type="button"
              onClick={copyMessage}
            >
              Copy enquiry
            </button>
            <p role="status">{copyStatus}</p>
            <textarea
              ref={manualCopy}
              readOnly
              aria-label="Formatted enquiry"
              rows={6}
              value={draft}
            />
          </div>
        )}
      </form>
    </section>
  )
}
