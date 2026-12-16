import { useState } from 'react';
import { motion } from 'framer-motion';
import SentAnimation from '../SentAnimation';
import { EMAIL } from '../../lib/content';
import { sfx } from '../../lib/sfx';

// Same behaviour as the previous contact form: validation, honeypot, and a
// POST to /api/contact (Resend).
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sendError, setSendError] = useState('');

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.name.trim()) er.name = 'Please add your name';
    if (!EMAIL_RE.test(form.email.trim())) er.email = 'Please add a valid email address';
    if (!form.message.trim()) er.message = 'Please write a message';
    if (Object.keys(er).length) return setErrors(er);

    const honey = e.target.elements._honey?.value || '';
    if (honey) return;

    setSending(true);
    setSendError('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, _honey: honey }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Request failed');
      sfx.chime();
      setSent(true);
    } catch {
      setSendError(`Could not send your message. Please try again, or email me at ${EMAIL}.`);
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="rr-form rr-sent">
        <SentAnimation />
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.9, duration: 0.5 }}>
          <h3 className="rr-h3">Message sent.</h3>
          <p className="rr-body">Thank you. I will get back to you soon.</p>
        </motion.div>
      </div>
    );
  }

  const field = (name, label, props = {}) => (
    <label className="rr-field">
      <span>{label}</span>
      {props.as === 'textarea' ? (
        <textarea name={name} rows={5} value={form[name]} onChange={onChange} aria-invalid={!!errors[name]} placeholder={props.placeholder} />
      ) : (
        <input name={name} type={props.type || 'text'} value={form[name]} onChange={onChange} aria-invalid={!!errors[name]} placeholder={props.placeholder} autoComplete={props.autoComplete} />
      )}
      {errors[name] && <em className="rr-error">{errors[name]}</em>}
    </label>
  );

  return (
    <form className="rr-form" onSubmit={onSubmit} noValidate>
      {/* Spam trap. display:none (not just off-screen) so browser autofill
          never fills it: a filled trap would silently drop a real message. */}
      <div className="rr-honey" aria-hidden="true">
        <input type="text" name="_honey" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
      {field('name', 'Name', { placeholder: 'Your name', autoComplete: 'name' })}
      {field('email', 'Email', { type: 'email', placeholder: 'you@company.com', autoComplete: 'email' })}
      {field('message', 'Message', { as: 'textarea', placeholder: 'The role, the project, or the record you need read…' })}
      {sendError && <em className="rr-error">{sendError}</em>}
      <button type="submit" className="rr-btn" disabled={sending}>
        {sending ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
