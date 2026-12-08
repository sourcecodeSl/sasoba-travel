import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, FileSignature, Loader2, PenLine, Printer } from 'lucide-react';
import { API_BASE } from '../data/content.js';
import AgreementDocument from '../agreement/AgreementDocument.jsx';
import SignaturePad from '../agreement/SignaturePad.jsx';

async function call(path, options) {
  let res;
  try {
    res = await fetch(`${API_BASE}/${path}`, options);
  } catch {
    throw new Error('No connection. Please check your internet and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

function SignPanel({ a, token, onSigned }) {
  const pad = useRef(null);
  const [name, setName] = useState(a.clientName || '');
  const [agree, setAgree] = useState(false);
  const [hasInk, setHasInk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const signature = pad.current?.toDataURL();
    if (!name.trim()) return setError('Please type your full name.');
    if (!signature) return setError('Please draw your signature in the box.');
    if (!agree) return setError('Please tick the box to accept the agreement.');
    setBusy(true);
    try {
      const data = await call(`public/agreements/${token}/sign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signerName: name.trim(), signature, agree }),
      });
      onSigned(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto mt-6 w-full max-w-3xl rounded-3xl bg-white p-5 shadow-luxe ring-1 ring-navy-900/5 sm:p-8 print:hidden">
      <div className="flex items-center gap-3">
        <span className="bg-feather grid h-11 w-11 place-items-center rounded-2xl text-white">
          <PenLine className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-display text-2xl font-semibold text-navy-900">Sign the agreement</h2>
          <p className="text-xs text-navy-800/55">Please read the agreement above, then sign below.</p>
        </div>
      </div>

      <label className="mt-6 block">
        <span className="mb-1.5 block text-xs font-semibold text-navy-800">Your full name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          className="w-full rounded-xl border border-navy-900/15 bg-white px-4 py-3 text-base text-navy-900 focus:border-teal focus:ring-2 focus:ring-teal/15 focus:outline-none"
        />
      </label>

      <div className="mt-5">
        <span className="mb-1.5 block text-xs font-semibold text-navy-800">Your signature</span>
        <SignaturePad ref={pad} onChange={setHasInk} />
      </div>

      <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl bg-cream/70 p-4">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-teal" />
        <span className="text-sm leading-relaxed text-navy-900">
          I have read and accept this tour agreement, including the price and the terms and conditions, and I agree that my electronic signature is legally binding.
        </span>
      </label>

      <AnimatePresence>
        {error && (
          <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
          </motion.p>
        )}
      </AnimatePresence>

      <button
        type="submit"
        disabled={busy}
        className={`mt-5 flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-base font-semibold text-white transition ${
          hasInk && agree && name.trim() ? 'bg-navy-900 hover:bg-teal' : 'bg-navy-900/40'
        } disabled:opacity-70`}
      >
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileSignature className="h-5 w-5" />} {busy ? 'Submitting…' : 'Sign and submit'}
      </button>
    </form>
  );
}

export default function AgreementPage() {
  const { token } = useParams();
  const [params] = useSearchParams();
  const [state, setState] = useState({ status: 'loading' });
  const [justSigned, setJustSigned] = useState(false);
  const autoPrint = params.get('print') === '1';

  useEffect(() => {
    const prevTitle = document.title;
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    return () => {
      document.title = prevTitle;
      robots.remove();
    };
  }, []);

  useEffect(() => {
    if (!/^[a-f0-9]{48}$/.test(token || '')) {
      setState({ status: 'error', message: 'This agreement link is not valid. Please ask Sasoba Travels for a new link.' });
      return;
    }
    call(`public/agreements/${token}`)
      .then((data) => setState({ status: 'ready', ...data }))
      .catch((e) => setState({ status: 'error', message: e.message }));
  }, [token]);

  const a = state.agreement;
  useEffect(() => {
    if (a) document.title = `Tour Agreement ${a.reference} · Sasoba Travels`;
  }, [a]);

  // Opened from the admin panel's "Print" button: print once the page has rendered.
  useEffect(() => {
    if (!autoPrint || state.status !== 'ready') return;
    const t = setTimeout(() => window.print(), 600);
    return () => clearTimeout(t);
  }, [autoPrint, state.status]);

  if (state.status === 'loading') {
    return (
      <div className="grid min-h-screen place-items-center bg-cream">
        <Loader2 className="h-8 w-8 animate-spin text-teal" />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="grid min-h-screen place-items-center bg-cream px-6">
        <div className="max-w-sm text-center">
          <img src="/brand/sasoba-peacock.png" alt="Sasoba Travels" className="mx-auto h-16 w-auto" />
          <p className="mt-6 font-display text-2xl text-navy-900">Agreement unavailable</p>
          <p className="mt-2 text-sm text-navy-800/60">{state.message}</p>
        </div>
      </div>
    );
  }

  const signed = a.status === 'signed';
  const cancelled = a.status === 'cancelled';

  return (
    <div className="min-h-screen bg-cream px-3 py-6 sm:px-6 sm:py-10 print:bg-white print:p-0">
      <AnimatePresence>
        {signed && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto mb-5 flex w-full max-w-3xl flex-col gap-3 rounded-3xl bg-navy-900 p-5 text-white sm:flex-row sm:items-center sm:p-6 print:hidden"
          >
            <motion.span initial={justSigned ? { scale: 0 } : false} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }} className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald/20">
              <CheckCircle2 className="h-7 w-7 text-emerald" />
            </motion.span>
            <div className="flex-1">
              <p className="font-display text-2xl font-semibold">{justSigned ? 'Thank you, your agreement is signed!' : 'This agreement has been signed'}</p>
              <p className="text-sm text-white/65">{justSigned ? 'Sasoba Travels has been notified. You can keep a copy for your records.' : 'A copy is shown below for your records.'}</p>
            </div>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 hover:bg-sun">
              <Printer className="h-4 w-4" /> Print / Save PDF
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {cancelled && (
        <div className="mx-auto mb-5 flex w-full max-w-3xl items-center gap-3 rounded-2xl bg-red-50 p-4 text-sm text-red-700 print:hidden">
          <AlertTriangle className="h-5 w-5 shrink-0" /> This booking has been cancelled. Please contact Sasoba Travels if you have any questions.
        </div>
      )}

      <div className="mx-auto max-w-3xl overflow-hidden rounded-3xl shadow-luxe ring-1 ring-navy-900/5 print:max-w-none print:rounded-none print:shadow-none print:ring-0">
        <AgreementDocument
          a={a}
          company={state.company}
          signatureSlot={
            <div className="mt-2 flex h-24 items-center justify-center rounded-xl border-2 border-dashed border-navy-900/15 text-xs text-navy-800/45 print:rounded-none print:border-0 print:border-b print:border-solid">
              <span className="print:hidden">Awaiting signature (sign below)</span>
            </div>
          }
        />
      </div>

      {!signed && !cancelled && (
        <SignPanel
          a={a}
          token={token}
          onSigned={(data) => {
            setJustSigned(true);
            setState({ status: 'ready', ...data });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      <p className="mx-auto mt-6 max-w-3xl text-center text-[11px] text-navy-800/40 print:hidden">Sasoba Travels · Secure agreement link · Please don’t share this link with others.</p>
    </div>
  );
}
