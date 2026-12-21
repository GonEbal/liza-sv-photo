import { useState, type FormEvent } from 'react';

export default function InquiryForm() {
  const [status,setStatus] = useState<'idle'|'sending'|'ok'|'error'>('idle');
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); setStatus('sending');
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/inquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(form))});
      setStatus(response.ok ? 'ok' : 'error');
      if (response.ok) event.currentTarget.reset();
    } catch { setStatus('error'); }
  }
  return <form onSubmit={submit}>
    <label>Name<input name="name" required minLength={1} maxLength={120} /></label>
    <label>Email<input name="email" type="email" required /></label>
    <label>Event date<input name="eventDate" type="date" /></label>
    <label>Tell me about your story<textarea name="message" required minLength={1} maxLength={3000} rows={7} /></label>
    <div className="honeypot" aria-hidden="true"><label>Website<input name="company_website" tabIndex={-1} autoComplete="off" /></label></div>
    <button type="submit" disabled={status==='sending'}>{status==='sending'?'Sending…':'Send inquiry'}</button>
    {status==='ok'&&<p role="status" className="form-status">Thank you. Your inquiry has been sent.</p>}
    {status==='error'&&<p role="alert" className="form-status">We could not send your inquiry. Please try again.</p>}
  </form>;
}
