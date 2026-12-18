import { useState, type FormEvent } from 'react'
import { CheckCircle2, Send } from 'lucide-react'
import { useI18n } from '../../i18n'
import { contactSchema, corporateEnquirySchema, validate, type FieldErrors } from '../../utils/validation'
import { readJSON, writeJSON } from '../../utils/storage'
import { Field, fieldProps } from './Field'
import { Button } from '../ui/Button'

const ENQ_KEY = 'bhs.demo.enquiries'
const save = (kind: string, data: unknown) => writeJSON(ENQ_KEY, [...readJSON<unknown[]>(ENQ_KEY, []), { kind, data, at: new Date().toISOString(), demo: true }])

function Success({ text, onReset }: { text: string; onReset: () => void }) {
  const { t } = useI18n()
  return (
    <div role="status" className="animate-fade-in flex flex-col items-center rounded-2xl bg-leaf-50 px-6 py-12 text-center">
      <CheckCircle2 className="size-12 text-leaf-600" />
      <p className="mt-4 max-w-md text-ink">{text}</p>
      <Button variant="outline" className="mt-6" onClick={onReset}>{t('common.send')} ↺</Button>
    </div>
  )
}

export function CorporateEnquiryForm() {
  const { t } = useI18n()
  const init = { name: '', company: '', email: '', phone: '', travellers: '1', duration: 'month', requirements: '', message: '' }
  const [v, setV] = useState(init)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [sent, setSent] = useState(false)
  const set = (k: keyof typeof init) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const r = validate(corporateEnquirySchema, v)
    if (!r.ok) return setErrors(r.errors)
    setErrors({})
    save('corporate', r.data)
    setSent(true)
  }
  if (sent) return <Success text={t('corporate.success')} onReset={() => { setV(init); setSent(false) }} />
  return (
    <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
      <Field id="ce-name" label={t('corporate.fullName')} error={errors.name}><input {...fieldProps('ce-name', errors.name)} autoComplete="name" value={v.name} onChange={set('name')} /></Field>
      <Field id="ce-company" label={t('corporate.company')} error={errors.company}><input {...fieldProps('ce-company', errors.company)} autoComplete="organization" value={v.company} onChange={set('company')} /></Field>
      <Field id="ce-email" label={t('corporate.workEmail')} error={errors.email}><input {...fieldProps('ce-email', errors.email)} type="email" dir="ltr" autoComplete="email" value={v.email} onChange={set('email')} /></Field>
      <Field id="ce-phone" label={t('corporate.phone')} error={errors.phone}><input {...fieldProps('ce-phone', errors.phone)} type="tel" dir="ltr" autoComplete="tel" value={v.phone} onChange={set('phone')} /></Field>
      <Field id="ce-trav" label={t('corporate.travellers')} error={errors.travellers}><input {...fieldProps('ce-trav', errors.travellers)} type="number" min={1} max={999} value={v.travellers} onChange={set('travellers')} /></Field>
      <Field id="ce-dur" label={t('corporate.duration')} error={errors.duration}>
        <select {...fieldProps('ce-dur', errors.duration)} value={v.duration} onChange={set('duration')}>
          {(['week', 'month', 'quarter', 'long'] as const).map((d) => <option key={d} value={d}>{t(`corporate.durations.${d}`)}</option>)}
        </select>
      </Field>
      <Field id="ce-req" label={t('corporate.requirements')} optional className="sm:col-span-2"><input {...fieldProps('ce-req')} placeholder={t('corporate.requirementsPlaceholder')} value={v.requirements} onChange={set('requirements')} /></Field>
      <Field id="ce-msg" label={t('corporate.message')} optional className="sm:col-span-2"><textarea {...fieldProps('ce-msg')} rows={4} value={v.message} onChange={set('message')} /></Field>
      <div className="sm:col-span-2"><Button type="submit" size="lg"><Send className="size-4 rtl:-scale-x-100" />{t('corporate.submit')}</Button></div>
    </form>
  )
}

export function ContactForm() {
  const { t } = useI18n()
  const init = { name: '', email: '', subject: 'booking', message: '' }
  const [v, setV] = useState(init)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [sent, setSent] = useState(false)
  const set = (k: keyof typeof init) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const r = validate(contactSchema, v)
    if (!r.ok) return setErrors(r.errors)
    setErrors({})
    save('contact', r.data)
    setSent(true)
  }
  if (sent) return <Success text={t('contact.success')} onReset={() => { setV(init); setSent(false) }} />
  return (
    <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
      <Field id="ct-name" label={t('contact.name')} error={errors.name}><input {...fieldProps('ct-name', errors.name)} autoComplete="name" value={v.name} onChange={set('name')} /></Field>
      <Field id="ct-email" label={t('contact.email')} error={errors.email}><input {...fieldProps('ct-email', errors.email)} type="email" dir="ltr" autoComplete="email" value={v.email} onChange={set('email')} /></Field>
      <Field id="ct-subject" label={t('contact.subject')} error={errors.subject} className="sm:col-span-2">
        <select {...fieldProps('ct-subject', errors.subject)} value={v.subject} onChange={set('subject')}>
          {(['booking', 'corporate', 'general'] as const).map((s) => <option key={s} value={s}>{t(`contact.subjects.${s}`)}</option>)}
        </select>
      </Field>
      <Field id="ct-msg" label={t('contact.message')} error={errors.message} className="sm:col-span-2"><textarea {...fieldProps('ct-msg', errors.message)} rows={5} value={v.message} onChange={set('message')} /></Field>
      <div className="sm:col-span-2"><Button type="submit" size="lg"><Send className="size-4 rtl:-scale-x-100" />{t('contact.submit')}</Button></div>
    </form>
  )
}
