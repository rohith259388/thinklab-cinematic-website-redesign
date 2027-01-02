'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { SERVICES } from '@/lib/content';
import { PrimaryButton, SecondaryButton } from '@/components/ui/SiteButton';

const SERVICE_CHOICES = ['', ...SERVICES.map((s) => s.title)];

type Status = 'idle' | 'sending' | 'done' | 'error';

/** The sheet of paper the form is written on. */
function Sheet({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`lf-sheet ${className}`}>{children}</div>;
}

/**
 * The final chamber — a visitor's idea re-enters the laboratory.
 */
export default function LeadForm({
  source = 'contact',
  service,
  onSent,
}: {
  source?: string;
  /** The service already chosen in "What can we help with?". */
  service?: string;
  /** Given: the caller supplies the page around the form and shows the thank-you (ContactBook). */
  onSent?: (name: string) => void;
}) {
  // The home, About, Reviews and service pages show a short version; the Contact page has every field.
  const compact = ['home', 'about', 'reviews'].includes(source) || source.startsWith('services');
  // The Projects page asks for the same few fields, under the form's own heading.
  const short = compact || source === 'projects';
  const SendButton = compact ? PrimaryButton : SecondaryButton;
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const [doneMsg, setDoneMsg] = useState('');
  const params = useSearchParams();
  const pre = params.get('service') ?? service ?? '';
  const preselect = SERVICES.some((s) => s.title === pre) ? pre : '';

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const phone = String(data.get('phone') ?? '').trim();
    if (!phone) {
      setError('Please provide your phone number. This field is required before submitting.');
      setStatus('error');
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 7) {
      setError('Please enter a valid phone number (at least 7 digits).');
      setStatus('error');
      return;
    }

    const payload = {
      name: data.get('name'),
      email: data.get('email'),
      phone,
      company: data.get('company'),
      service: data.get('service'),
      message: data.get('message'),
      source,
    };
    setStatus('sending');
    setError('');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error ?? 'Your message could not be sent. Please try again.');
        setStatus('error');
        return;
      }
      form.reset();
      if (onSent) {
        setStatus('idle');
        onSent(String(payload.name ?? '').trim());
        return;
      }
      setDoneMsg(json.message ?? 'The idea has been received.');
      setStatus('done');
    } catch {
      setError('We couldn’t send your message. Please check your connection and try again.');
      setStatus('error');
    }
  };

  if (status === 'done') {
    return (
      <Sheet className="lf-done">
        <h3 className="lf-title" role="status">Thanks for saying hello.</h3>
        <p className="lf-note">{doneMsg}</p>
        <SecondaryButton onClick={() => setStatus('idle')}>Send another enquiry</SecondaryButton>
      </Sheet>
    );
  }

  const fields = (
    <form onSubmit={submit} aria-label="Project enquiry form">
      {/* On those pages the section's own heading introduces the form. */}
      {!compact && <h3 className="lf-title">Tell us what you have in mind.</h3>}

      <div className="lf-grid">
        <label className="lf-label">
          Your name *
          <input required minLength={2} maxLength={160} name="name" className="lf-input" placeholder="Full name" autoComplete="name" />
        </label>
        <label className="lf-label">
          Email *
          <input required type="email" name="email" className="lf-input" placeholder="you@company.com" autoComplete="email" />
        </label>
        <label className="lf-label">
          Phone number *
          <input
            required
            type="tel"
            name="phone"
            className="lf-input"
            placeholder="Include your country code"
            autoComplete="tel"
            minLength={7}
            maxLength={25}
            pattern="^[+0-9\s\-()]{7,25}$"
            // A title would pop up on hover, so the message is set only when the number is wrong.
            onInvalid={(e) => {
              const field = e.currentTarget;
              field.setCustomValidity(field.validity.valueMissing ? '' : 'Please enter a valid phone number (at least 7 digits)');
            }}
            onInput={(e) => e.currentTarget.setCustomValidity('')}
          />
        </label>
        {short ? (
          <label className="lf-label">
            What can we help with?
            <select key={preselect} name="service" defaultValue={preselect} className="lf-input lf-select">
              {SERVICE_CHOICES.map((title) => (
                <option key={title} value={title}>{title || 'Not sure yet, guide me'}</option>
              ))}
            </select>
          </label>
        ) : (
          <label className="lf-label">
            Company
            <input name="company" className="lf-input" placeholder="Company or brand name" autoComplete="organization" />
          </label>
        )}
      </div>

      {!short && (
        <fieldset className="lf-services" key={preselect}>
          <legend className="lf-label">What can we help with?</legend>
          {SERVICE_CHOICES.map((title) => (
            <label key={title} className="lf-tag">
              <input type="radio" name="service" value={title} defaultChecked={title === preselect} />
              <span>{title || 'Not sure yet, guide me'}</span>
            </label>
          ))}
        </fieldset>
      )}

      <label className="lf-label">
        The idea *
        <textarea
          required
          name="message"
          minLength={10}
          maxLength={4000}
          rows={short ? 2 : 3}
          className="lf-input"
          placeholder="Tell us about your project, goals and timeline"
        />
      </label>

      {status === 'error' && (
        <p role="alert" className="lf-error">
          {error}
        </p>
      )}

      <div className="lf-foot">
        <SendButton
          type="submit"
          disabled={status === 'sending'}
          icon={status === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : undefined}
        >
          {status === 'sending' ? 'Sending your message' : 'Send your enquiry'}
        </SendButton>
        {/* The Projects page already says this in the steps beside the form. */}
        {(compact || !short) && <p className="lf-note">We reply within one business day.</p>}
      </div>
    </form>
  );

  return onSent ? fields : <Sheet className={short ? 'lf-compact' : ''}>{fields}</Sheet>;
}
