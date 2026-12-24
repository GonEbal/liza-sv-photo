import { useState, type FormEvent } from 'react';
import { trackEvent } from '../lib/analytics';

export default function InquiryForm() {
  const [status,setStatus] = useState<'idle'|'sending'|'ok'|'error'>('idle');
  const [otherSelected, setOtherSelected] = useState(false);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); setStatus('sending');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const name = [form.get('firstName'), form.get('lastName')].map(value => String(value ?? '').trim()).filter(Boolean).join(' ');
    const partnerName = [form.get('partnerFirstName'), form.get('partnerLastName')].map(value => String(value ?? '').trim()).filter(Boolean).join(' ');
    const services = form.getAll('services').map(String);
    form.delete('firstName');
    form.delete('lastName');
    form.delete('partnerFirstName');
    form.delete('partnerLastName');
    try {
      const response = await fetch('/api/inquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ ...Object.fromEntries(form), name, partnerName, services })});
      const nextStatus = response.ok ? 'ok' : 'error';
      setStatus(nextStatus);
      trackEvent({ name: 'inquiry_submitted', props: { status: nextStatus } });
      if (response.ok) {
        formElement.reset();
        setOtherSelected(false);
      }
    } catch {
      setStatus('error');
      trackEvent({ name: 'inquiry_submitted', props: { status: 'error' } });
    }
  }
  return <form className="inquiry-form" onSubmit={submit}>
    <fieldset className="name-group">
      <legend>Your name <span>(required)</span></legend>
      <div className="name-fields">
        <label>First name<input name="firstName" required maxLength={60} autoComplete="given-name" /></label>
        <label>Last name<input name="lastName" maxLength={59} autoComplete="family-name" /></label>
      </div>
    </fieldset>
    <fieldset className="name-group">
      <legend>Partner's name <span>(optional)</span></legend>
      <div className="name-fields">
        <label>First name<input name="partnerFirstName" maxLength={60} /></label>
        <label>Last name<input name="partnerLastName" maxLength={59} /></label>
      </div>
    </fieldset>
    <label>Email <span>(required)</span><input name="email" type="email" required autoComplete="email" /></label>
    <label>Instagram handle <span>(optional)</span><input name="instagram" maxLength={120} /></label>
    <label>Event date <span>(optional)</span><input name="eventDate" type="date" /></label>
    <label>Location or venue <span>(optional)</span><input name="location" maxLength={200} /></label>
    <fieldset className="services-group">
      <legend>What are you interested in? <span>(optional)</span></legend>
      <p>Choose all that apply</p>
      <div className="service-options">
        {['Wedding', 'SF City Hall Wedding', 'Marin Civic Center Wedding', 'Elopement', 'Engagement Session', 'Maternity Session'].map(service =>
          <label className="service-option" key={service}><input type="checkbox" name="services" value={service} /><span>{service}</span></label>
        )}
        <label className="service-option"><input type="checkbox" name="services" value="Other" checked={otherSelected} onChange={event => setOtherSelected(event.target.checked)} /><span>Other</span></label>
      </div>
      <label className="other-service" hidden={!otherSelected}>Please describe<input name="otherService" maxLength={200} disabled={!otherSelected} /></label>
    </fieldset>
    <label>Estimated photography budget <span>(optional)</span><input name="budget" maxLength={120} /></label>
    <label>Planner's name and contact information <span>(optional)</span><input name="planner" maxLength={300} /></label>
    <label>Tell me about your story and plans <span>(required)</span><textarea name="message" required minLength={1} maxLength={3000} rows={5} /></label>
    <label>How did you find me? <span>(optional)</span><input name="referral" maxLength={200} /></label>
    <div className="honeypot" aria-hidden="true"><label>Website<input name="company_website" tabIndex={-1} autoComplete="off" /></label></div>
    <button type="submit" disabled={status==='sending'}>{status==='sending'?'Sending…':'Send inquiry'}</button>
    {status==='ok'&&<p role="status" className="form-status">Thank you. Your inquiry has been sent.</p>}
    {status==='error'&&<p role="alert" className="form-status">We could not send your inquiry. Please try again.</p>}
  </form>;
}
