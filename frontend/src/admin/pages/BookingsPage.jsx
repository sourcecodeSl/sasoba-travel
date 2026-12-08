import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Ban,
  BedDouble,
  CheckCircle2,
  Copy,
  ExternalLink,
  FilePlus2,
  FileSignature,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../api.js';
import PageHeader from '../ui/PageHeader.jsx';
import { inputCls } from '../ui/Fields.jsx';
import { useToast } from '../ui/Toast.jsx';
import { useConfirm } from '../ui/Confirm.jsx';
import { timeAgo } from './EnquiriesPage.jsx';
import { WhatsAppIcon } from '../../components/ui/BrandIcons.jsx';
import AgreementDocument, { DEFAULT_INCLUSIONS, DEFAULT_TERMS, computeTotal, formatMoney, nightsBetween } from '../../agreement/AgreementDocument.jsx';

export const BOOKING_STATUS = {
  draft: { label: 'Draft', dot: 'bg-navy-800/30', pill: 'bg-navy-900/5 text-navy-800/70' },
  sent: { label: 'Awaiting signature', dot: 'bg-gold', pill: 'bg-sun/20 text-navy-900' },
  signed: { label: 'Signed', dot: 'bg-emerald', pill: 'bg-emerald/15 text-teal' },
  cancelled: { label: 'Cancelled', dot: 'bg-red-400', pill: 'bg-red-50 text-red-600' },
};
const TABS = [{ id: '', label: 'All' }, ...Object.entries(BOOKING_STATUS).map(([id, s]) => ({ id, label: s.label }))];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'AUD', 'LKR', 'INR'];
const ROOM_TYPES = ['Double room', 'Twin room', 'Triple room', 'Single room', 'Family room', 'Deluxe room', 'Suite', 'Villa'];

export const agreementUrl = (token) => `${window.location.origin}/agreement/${token}`;

const blank = () => ({
  clientName: '',
  country: '',
  phone: '',
  email: '',
  packageName: '',
  startDate: '',
  endDate: '',
  adults: 2,
  children: 0,
  rooms: [{ type: 'Double room', count: 1, nights: 1, rate: '' }],
  extras: [],
  currency: 'USD',
  advance: '',
  inclusions: DEFAULT_INCLUSIONS,
  terms: DEFAULT_TERMS,
  notes: '',
});

// ── Small form pieces ──────────────────────────────────────

function F({ label, required, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-navy-800">
          {label} {required && <span className="text-sunset">*</span>}
        </span>
        {hint && <span className="text-[11px] text-navy-800/45">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

function Card({ title, icon: Icon, children, action }) {
  return (
    <section className="rounded-3xl bg-white p-5 ring-1 ring-navy-900/5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-navy-900">
          {Icon && <Icon className="h-4.5 w-4.5 text-teal" />} {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Editor({ initial, journeys, onSaved, onCancel }) {
  const toast = useToast();
  const [f, setF] = useState(() => {
    if (!initial) return blank();
    return {
      ...blank(),
      ...initial,
      startDate: initial.startDate || '',
      endDate: initial.endDate || '',
      advance: initial.advance || '',
      rooms: initial.rooms?.length ? initial.rooms : [],
      extras: initial.extras || [],
      inclusions: initial.inclusions ?? '',
      terms: initial.terms ?? '',
      notes: initial.notes ?? '',
    };
  });
  const [busy, setBusy] = useState(false);
  const set = (patch) => setF((x) => ({ ...x, ...patch }));
  const nights = nightsBetween(f.startDate, f.endDate);
  const total = computeTotal(f.rooms, f.extras);

  // When the dates change, room lines still on the old night count follow the new one.
  const prevNights = useRef(nights);
  useEffect(() => {
    if (nights && nights !== prevNights.current) {
      setF((x) => ({ ...x, rooms: x.rooms.map((r) => (!prevNights.current || Number(r.nights) === prevNights.current || !r.nights ? { ...r, nights } : r)) }));
    }
    prevNights.current = nights;
  }, [nights]);

  const setRoom = (i, patch) => set({ rooms: f.rooms.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const setExtra = (i, patch) => set({ extras: f.extras.map((r, j) => (j === i ? { ...r, ...patch } : r)) });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...f, rooms: f.rooms.filter((r) => r.type?.trim()), extras: f.extras.filter((x) => x.label?.trim()) };
      const { item } = initial ? await api(`admin/bookings/${initial.id}`, { method: 'PUT', body }) : await api('admin/bookings', { method: 'POST', body });
      toast(initial ? 'Agreement updated' : 'Agreement created. Share the link with your client.');
      onSaved(item);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.form onSubmit={save} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onCancel} className="inline-flex items-center gap-1 text-sm text-navy-800/60 hover:text-navy-900">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <p className="font-display text-2xl font-semibold text-navy-900">{initial ? `Edit ${initial.reference}` : 'New tour booking'}</p>
      </div>

      <Card title="Client">
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Client name" required className="sm:col-span-2">
            <input className={inputCls} value={f.clientName} onChange={(e) => set({ clientName: e.target.value })} placeholder="e.g. Anna & Thomas Müller" required />
          </F>
          <F label="Country">
            <input className={inputCls} value={f.country} onChange={(e) => set({ country: e.target.value })} placeholder="e.g. Germany" />
          </F>
          <F label="Telephone" hint="With country code, for WhatsApp">
            <input className={inputCls} value={f.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="+49 151 2345 6789" inputMode="tel" />
          </F>
          <F label="Email" className="sm:col-span-2">
            <input className={inputCls} type="email" value={f.email} onChange={(e) => set({ email: e.target.value })} placeholder="Optional" />
          </F>
        </div>
      </Card>

      <Card title="Tour">
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Tour package" required hint="Pick a journey or type your own" className="sm:col-span-2">
            <input className={inputCls} list="booking-journeys" value={f.packageName} onChange={(e) => set({ packageName: e.target.value })} placeholder="e.g. Royal Heritage – 10 days" required />
            <datalist id="booking-journeys">
              {journeys.map((j) => (
                <option key={j.id} value={`${j.title} – ${j.days} days`} />
              ))}
            </datalist>
          </F>
          <F label="Arrival date">
            <input className={inputCls} type="date" value={f.startDate} onChange={(e) => set({ startDate: e.target.value })} />
          </F>
          <F label="Departure date" hint={nights ? `${nights} nights` : ''}>
            <input className={inputCls} type="date" value={f.endDate} min={f.startDate || undefined} onChange={(e) => set({ endDate: e.target.value })} />
          </F>
          <F label="Adults">
            <input className={inputCls} type="number" min={1} max={99} value={f.adults} onChange={(e) => set({ adults: e.target.value })} />
          </F>
          <F label="Children">
            <input className={inputCls} type="number" min={0} max={99} value={f.children} onChange={(e) => set({ children: e.target.value })} />
          </F>
        </div>
      </Card>

      <Card
        title="Rooms and price"
        icon={BedDouble}
        action={
          <select value={f.currency} onChange={(e) => set({ currency: e.target.value })} className="rounded-full border border-navy-900/10 bg-white px-3 py-1.5 text-sm font-semibold text-navy-900" aria-label="Currency">
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        }
      >
        <datalist id="booking-room-types">
          {ROOM_TYPES.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        <div className="space-y-3">
          {f.rooms.map((r, i) => (
            <div key={i} className="grid grid-cols-6 gap-2 rounded-2xl bg-cream/60 p-3 sm:grid-cols-12 sm:items-end">
              <F label="Room type" className="col-span-6 sm:col-span-4">
                <input className={inputCls} list="booking-room-types" value={r.type} onChange={(e) => setRoom(i, { type: e.target.value })} placeholder="Double room" />
              </F>
              <F label="Rooms" className="col-span-2 sm:col-span-2">
                <input className={inputCls} type="number" min={1} value={r.count} onChange={(e) => setRoom(i, { count: e.target.value })} />
              </F>
              <F label="Nights" className="col-span-2 sm:col-span-2">
                <input className={inputCls} type="number" min={1} value={r.nights} onChange={(e) => setRoom(i, { nights: e.target.value })} />
              </F>
              <F label="Rate / night" className="col-span-2 sm:col-span-2">
                <input className={inputCls} type="number" min={0} step="0.01" value={r.rate} onChange={(e) => setRoom(i, { rate: e.target.value })} placeholder="0" />
              </F>
              <div className="col-span-6 flex items-center justify-between gap-2 sm:col-span-2 sm:flex-col sm:items-end">
                <span className="text-sm font-semibold tabular-nums text-navy-900">{formatMoney((Number(r.count) || 0) * (Number(r.nights) || 0) * (Number(r.rate) || 0), f.currency)}</span>
                <button type="button" onClick={() => set({ rooms: f.rooms.filter((_, j) => j !== i) })} className="rounded-lg p-1.5 text-navy-800/40 hover:bg-red-50 hover:text-red-500" aria-label="Remove room">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
          {f.extras.map((x, i) => (
            <div key={`x${i}`} className="grid grid-cols-6 gap-2 rounded-2xl border border-dashed border-navy-900/10 p-3 sm:grid-cols-12 sm:items-end">
              <F label="Other charge" className="col-span-4 sm:col-span-8">
                <input className={inputCls} value={x.label} onChange={(e) => setExtra(i, { label: e.target.value })} placeholder="e.g. Private vehicle & chauffeur guide, 10 days" />
              </F>
              <F label="Amount" className="col-span-2 sm:col-span-2">
                <input className={inputCls} type="number" min={0} step="0.01" value={x.amount} onChange={(e) => setExtra(i, { amount: e.target.value })} placeholder="0" />
              </F>
              <div className="col-span-6 flex justify-end sm:col-span-2">
                <button type="button" onClick={() => set({ extras: f.extras.filter((_, j) => j !== i) })} className="rounded-lg p-1.5 text-navy-800/40 hover:bg-red-50 hover:text-red-500" aria-label="Remove charge">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => set({ rooms: [...f.rooms, { type: '', count: 1, nights: nights || 1, rate: '' }] })} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold ring-1 ring-navy-900/10 hover:ring-teal">
            <Plus className="h-3.5 w-3.5" /> Add room
          </button>
          <button type="button" onClick={() => set({ extras: [...f.extras, { label: '', amount: '' }] })} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold ring-1 ring-navy-900/10 hover:ring-teal">
            <Plus className="h-3.5 w-3.5" /> Add other charge (transport, guide, tickets…)
          </button>
        </div>

        <div className="mt-5 grid gap-4 rounded-2xl bg-navy-900 p-5 text-white sm:grid-cols-3 sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sun">Total price</p>
            <p className="font-display text-3xl font-semibold tabular-nums">{formatMoney(total, f.currency)}</p>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-xs text-white/60">Advance payment</span>
            <input type="number" min={0} step="0.01" value={f.advance} onChange={(e) => set({ advance: e.target.value })} placeholder="0" className="w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-sun focus:outline-none" />
          </label>
          <div>
            <p className="text-xs text-white/60">Balance due</p>
            <p className="text-lg font-semibold tabular-nums">{formatMoney(Math.max(0, total - (Number(f.advance) || 0)), f.currency)}</p>
          </div>
        </div>
      </Card>

      <Card title="Agreement text">
        <div className="space-y-4">
          <F label="The price includes" hint="One item per line">
            <textarea className={`${inputCls} min-h-28 resize-y`} value={f.inclusions} onChange={(e) => set({ inclusions: e.target.value })} />
          </F>
          <F label="Terms and conditions" hint="One clause per line">
            <textarea className={`${inputCls} min-h-56 resize-y text-[13px] leading-relaxed`} value={f.terms} onChange={(e) => set({ terms: e.target.value })} />
          </F>
          <F label="Private notes" hint="Only your team sees this">
            <textarea className={`${inputCls} min-h-20 resize-y bg-sun/5`} value={f.notes} onChange={(e) => set({ notes: e.target.value })} />
          </F>
        </div>
      </Card>

      <div className="sticky bottom-3 z-10 flex justify-end gap-2 rounded-full bg-white/90 p-2 shadow-luxe ring-1 ring-navy-900/5 backdrop-blur">
        <button type="button" onClick={onCancel} className="rounded-full px-5 py-2.5 text-sm font-medium text-navy-800/70 hover:text-navy-900">
          Cancel
        </button>
        <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-teal disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSignature className="h-4 w-4" />} {initial ? 'Save changes' : 'Create agreement link'}
        </button>
      </div>
    </motion.form>
  );
}

// ── Detail ──────────────────────────────────────────────────

function Detail({ b, company, onEdit, onChange, onDelete, onBack }) {
  const toast = useToast();
  const [notes, setNotes] = useState(b.notes || '');
  useEffect(() => setNotes(b.notes || ''), [b.id, b.notes]);
  const url = agreementUrl(b.token);
  const first = b.clientName.split(/[\s&]+/)[0];
  const digits = (b.phone || '').replace(/\D/g, '');
  const message = `Dear ${first},\n\nThank you for booking your Sri Lanka tour with Sasoba Travels. Please read and sign your tour agreement (${b.reference}) here:\n${url}\n\nYou can sign it on your phone with your finger. Let us know if you have any questions.\n\nSasoba Travels`;
  const s = BOOKING_STATUS[b.status];
  const signed = b.status === 'signed';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied');
    } catch {
      window.prompt('Copy this link:', url);
    }
  };

  return (
    <motion.article key={b.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex flex-col gap-5">
      <header className="rounded-3xl bg-white p-5 ring-1 ring-navy-900/5 sm:p-6">
        <button type="button" onClick={onBack} className="mb-3 inline-flex items-center gap-1 text-sm text-navy-800/60 lg:hidden">
          <ArrowLeft className="h-4 w-4" /> All bookings
        </button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-xs font-semibold text-teal">{b.reference}</p>
            <h2 className="truncate font-display text-3xl font-semibold text-navy-900">{b.clientName}</h2>
            <p className="text-sm text-navy-800/60">
              {b.packageName} · {formatMoney(b.totalPrice, b.currency)}
            </p>
          </div>
          <span className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold ${s.pill}`}>
            <span className={`h-2 w-2 rounded-full ${s.dot}`} /> {s.label}
          </span>
        </div>

        {signed ? (
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-emerald/10 p-4">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-teal" />
            <p className="text-sm text-navy-900">
              Signed by <strong>{b.signed.signerName}</strong> {timeAgo(b.signed.signedAt)}.
            </p>
          </div>
        ) : (
          b.status === 'sent' && (
            <div className="mt-4 rounded-2xl bg-cream/70 p-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-navy-800/50">Agreement link for the client</p>
              <div className="flex items-center gap-2">
                <input readOnly value={url} onFocus={(e) => e.target.select()} className="min-w-0 flex-1 rounded-xl bg-white px-3 py-2 font-mono text-xs text-navy-900 ring-1 ring-navy-900/10" />
                <button type="button" onClick={copy} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-navy-900 px-3 py-2 text-xs font-semibold text-white hover:bg-teal">
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
              </div>
            </div>
          )
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {b.status === 'sent' && digits.length > 6 && (
            <a href={`https://wa.me/${digits}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-white hover:brightness-110">
              <WhatsAppIcon className="h-4 w-4" /> Send on WhatsApp
            </a>
          )}
          {b.status === 'sent' && b.email && (
            <a href={`mailto:${b.email}?subject=${encodeURIComponent(`Your tour agreement ${b.reference} – Sasoba Travels`)}&body=${encodeURIComponent(message)}`} className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-teal">
              <Mail className="h-4 w-4" /> Send by email
            </a>
          )}
          <a href={`${url}?print=1`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-navy-900/10 hover:ring-teal">
            <Printer className="h-4 w-4" /> Print / PDF
          </a>
          <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-navy-900/10 hover:ring-teal">
            <ExternalLink className="h-4 w-4" /> Open
          </a>
          {!signed && b.status !== 'cancelled' && (
            <button type="button" onClick={onEdit} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-navy-900/10 hover:ring-teal">
              <Pencil className="h-4 w-4" /> Edit
            </button>
          )}
          {b.status === 'cancelled' ? (
            !signed && (
              <button type="button" onClick={() => onChange({ status: 'sent' })} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-navy-900/10 hover:ring-teal">
                <RefreshCw className="h-4 w-4" /> Reopen
              </button>
            )
          ) : (
            <button type="button" onClick={() => onChange({ status: 'cancelled' })} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-navy-800/55 hover:bg-red-50 hover:text-red-600">
              <Ban className="h-4 w-4" /> Cancel booking
            </button>
          )}
          <button type="button" onClick={onDelete} className="ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-navy-800/50 hover:bg-red-50 hover:text-red-600">
            <Trash2 className="h-4 w-4" /> Delete
          </button>
        </div>

        <div className="mt-5">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-navy-800/45">Private notes</p>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => notes !== (b.notes || '') && onChange({ notes })}
            rows={2}
            placeholder="Only your team sees this, e.g. “Advance received 12 Dec”"
            className="w-full resize-y rounded-2xl border border-navy-900/10 bg-sun/5 px-4 py-3 text-sm focus:border-gold focus:ring-2 focus:ring-sun/30 focus:outline-none"
          />
        </div>
      </header>

      <div className="overflow-hidden rounded-3xl ring-1 ring-navy-900/5">
        <AgreementDocument a={b} company={company} />
      </div>
    </motion.article>
  );
}

// ── Page ────────────────────────────────────────────────────

export default function BookingsPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const selectedId = Number(params.get('id')) || null;
  const mode = params.get('new') ? 'new' : params.get('edit') ? 'edit' : 'view';
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [journeys, setJourneys] = useState([]);
  const [company, setCompany] = useState({});

  const setParam = useCallback(
    (patch) => {
      const next = new URLSearchParams(params);
      Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
      setParams(next, { replace: true });
    },
    [params, setParams]
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ ...(status && { status }), ...(q && { q }) }).toString();
      setData(await api(`admin/bookings${qs ? `?${qs}` : ''}`));
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [status, q, toast]);

  useEffect(() => {
    const t = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  useEffect(() => {
    api('admin/content/journeys')
      .then((d) => setJourneys(d.items || []))
      .catch(() => {});
    api('admin/settings/contact')
      .then((d) => setCompany(d.value || {}))
      .catch(() => {});
  }, []);

  // Full record (with the signature) for the open booking.
  useEffect(() => {
    if (!selectedId) return setSelected(null);
    let alive = true;
    api(`admin/bookings/${selectedId}`)
      .then((d) => {
        if (!alive) return;
        setSelected(d.item);
        // Opening a newly signed agreement marks it as seen: refresh the list and the sidebar badge.
        if (data?.items.find((i) => i.id === d.item.id)?.unseen) load();
      })
      .catch((e) => {
        toast(e.message, 'error');
        setParam({ id: null, edit: null });
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // While a link is waiting for the client, check every 15 s and celebrate when it comes back signed.
  const knownSigned = useRef(null);
  useEffect(() => {
    if (!data) return;
    const ids = new Set(data.items.filter((i) => i.status === 'signed').map((i) => i.id));
    if (knownSigned.current) {
      data.items
        .filter((i) => i.status === 'signed' && !knownSigned.current.has(i.id))
        .forEach((i) => {
          toast(`✍️ ${i.clientName} just signed agreement ${i.reference}`);
          if (i.id === selectedId) api(`admin/bookings/${i.id}`).then((d) => setSelected(d.item));
        });
    }
    knownSigned.current = ids;
  }, [data, selectedId, toast]);
  useEffect(() => {
    if (!data?.counts?.sent) return;
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [data?.counts?.sent, load]);

  const items = data?.items || [];
  const total = data ? Object.values(data.counts).reduce((a, b) => a + b, 0) : 0;

  const update = async (patch) => {
    try {
      const { item } = await api(`admin/bookings/${selected.id}`, { method: 'PUT', body: patch });
      setSelected(item);
      toast(patch.status === 'cancelled' ? 'Booking cancelled; the link no longer accepts a signature' : patch.status ? 'Booking reopened' : 'Notes saved');
      load();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const remove = async () => {
    const b = selected;
    if (!(await confirm({ title: `Delete ${b.reference}?`, text: b.status === 'signed' ? 'This agreement is signed. Deleting it removes the signed record permanently.' : 'The agreement link will stop working.' }))) return;
    try {
      await api(`admin/bookings/${b.id}`, { method: 'DELETE' });
      setParam({ id: null });
      toast('Booking deleted');
      load();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const showRight = mode !== 'view' || selected;

  const right = useMemo(() => {
    if (mode === 'new') {
      return (
        <Editor
          key="new"
          journeys={journeys}
          onCancel={() => setParam({ new: null })}
          onSaved={(item) => {
            setSelected(item);
            setParam({ new: null, id: item.id, status: null });
            load();
          }}
        />
      );
    }
    if (mode === 'edit' && selected) {
      return (
        <Editor
          key={`edit${selected.id}`}
          initial={selected}
          journeys={journeys}
          onCancel={() => setParam({ edit: null })}
          onSaved={(item) => {
            setSelected(item);
            setParam({ edit: null });
            load();
          }}
        />
      );
    }
    if (selected) {
      return <Detail b={selected} company={company} onEdit={() => setParam({ edit: '1' })} onChange={update} onDelete={remove} onBack={() => setParam({ id: null })} />;
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, selected, journeys, company]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Sales" title="Tour Bookings" text="Create a tour agreement, send the private link to your client, and they sign it on their phone. Signed agreements appear here, ready to print.">
        <button type="button" onClick={load} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-medium ring-1 ring-navy-900/10 hover:ring-teal">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
        <button type="button" onClick={() => setParam({ new: '1', id: null, edit: null })} className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal">
          <FilePlus2 className="h-4 w-4" /> New booking
        </button>
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-[minmax(18rem,22rem)_1fr]">
        <section className={`flex max-h-[calc(100vh-12rem)] min-h-[60vh] flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-navy-900/5 lg:sticky lg:top-6 ${showRight ? 'hidden lg:flex' : 'flex'}`}>
          <div className="space-y-3 border-b border-navy-900/5 p-4">
            <label className="flex items-center gap-2 rounded-full bg-cream px-4 py-2.5">
              <Search className="h-4 w-4 text-navy-800/40" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search client, ref, package…" className="w-full bg-transparent text-sm focus:outline-none" />
              {q && (
                <button type="button" onClick={() => setQ('')} aria-label="Clear search">
                  <X className="h-4 w-4 text-navy-800/40" />
                </button>
              )}
            </label>
            <div className="no-scrollbar flex gap-1 overflow-x-auto">
              {TABS.map((t) => {
                const count = t.id ? data?.counts?.[t.id] : total;
                return (
                  <button
                    key={t.id || 'all'}
                    type="button"
                    onClick={() => setParam({ status: t.id, id: null, edit: null, new: null })}
                    className={`relative shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${status === t.id ? 'text-white' : 'text-navy-800/60 hover:text-navy-900'}`}
                  >
                    {status === t.id && <motion.span layoutId="booking-tab" className="absolute inset-0 rounded-full bg-navy-900" transition={{ type: 'spring', stiffness: 400, damping: 30 }} />}
                    <span className="relative">
                      {t.label} {count > 0 && <span className="opacity-60">{count}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <ul className="flex-1 divide-y divide-navy-900/5 overflow-y-auto">
            {!data ? (
              Array.from({ length: 5 }, (_, i) => <li key={i} className="m-3 h-16 animate-pulse rounded-2xl bg-cream" />)
            ) : items.length === 0 ? (
              <li className="flex flex-col items-center px-6 py-16 text-center">
                <FileSignature className="h-10 w-10 text-navy-800/20" />
                <p className="mt-3 font-display text-xl text-navy-900">{q ? 'No matches' : 'No bookings yet'}</p>
                <p className="mt-1 text-xs text-navy-800/50">Click “New booking” to create your first tour agreement.</p>
              </li>
            ) : (
              <AnimatePresence initial={false}>
                {items.map((b) => (
                  <motion.li key={b.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <button
                      type="button"
                      onClick={() => setParam({ id: b.id, edit: null, new: null })}
                      className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition ${selectedId === b.id && mode !== 'new' ? 'bg-teal/[0.07]' : 'hover:bg-cream/60'}`}
                    >
                      <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${BOOKING_STATUS[b.status].dot}`} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className={`truncate text-sm ${b.unseen ? 'font-bold text-navy-900' : 'font-medium text-navy-900/85'}`}>{b.clientName}</span>
                          <span className="shrink-0 text-[11px] text-navy-800/45">{timeAgo(b.signed?.signedAt || b.createdAt)}</span>
                        </span>
                        <span className="block truncate text-xs text-navy-800/55">
                          {b.reference} · {b.packageName}
                        </span>
                        <span className="mt-0.5 flex items-center gap-2 text-xs">
                          <span className="font-semibold tabular-nums text-navy-900/80">{formatMoney(b.totalPrice, b.currency)}</span>
                          <span className="text-navy-800/45">{BOOKING_STATUS[b.status].label}</span>
                          {b.unseen && <span className="rounded-full bg-emerald px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">New</span>}
                        </span>
                      </span>
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            )}
          </ul>
        </section>

        <section className={`min-w-0 ${showRight ? 'block' : 'hidden lg:block'}`}>
          {right || (
            <div className="flex h-full min-h-[60vh] flex-col items-center justify-center rounded-3xl border-2 border-dashed border-navy-900/10 p-10 text-center">
              <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }} className="bg-feather grid h-16 w-16 place-items-center rounded-3xl text-white shadow-glow">
                <FileSignature className="h-7 w-7" />
              </motion.div>
              <p className="mt-5 font-display text-2xl text-navy-900">Online tour agreements</p>
              <ol className="mt-3 max-w-sm space-y-1 text-left text-sm text-navy-800/60">
                <li>1. Create a booking with the client’s details, rooms and price.</li>
                <li>2. Send the link by WhatsApp or email.</li>
                <li>3. The client signs on their phone. You’re notified here.</li>
                <li>4. Print or save the signed agreement as a PDF.</li>
              </ol>
              <button type="button" onClick={() => setParam({ new: '1' })} className="mt-6 inline-flex items-center gap-2 rounded-full bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal">
                <FilePlus2 className="h-4 w-4" /> New booking
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
