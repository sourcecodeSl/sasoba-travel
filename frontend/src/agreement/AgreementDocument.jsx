/**
 * The tour agreement as the guest reads, signs and prints it.
 * Used by the public signing page (/agreement/:token) and the admin preview, so both always match.
 */

export const DEFAULT_INCLUSIONS = `Accommodation as listed above with daily breakfast
Private air-conditioned vehicle with an English-speaking chauffeur guide
Airport pick-up and drop-off
All government taxes and service charges`;

export const DEFAULT_TERMS = `1. Booking and payment. The booking is confirmed once this agreement is signed and the advance payment is received. The balance is payable before or on arrival in Sri Lanka, unless agreed otherwise in writing.
2. Cancellation by the client. Cancellations must be sent in writing. More than 30 days before arrival: the advance is refunded less bank charges and any non-refundable hotel deposits. 30 to 15 days before arrival: 50% of the total price is charged. Less than 15 days before arrival or no-show: 100% of the total price is charged.
3. Changes. Requests to change dates, hotels or the itinerary are subject to availability and may change the price. Sasoba Travels will confirm any difference in writing before making the change.
4. Changes by Sasoba Travels. If a hotel or service becomes unavailable, Sasoba Travels will provide an alternative of the same or a higher standard at no extra cost.
5. Travel documents and insurance. The client is responsible for valid passports, visas (ETA) and comprehensive travel insurance covering medical costs and cancellation.
6. Liability. Sasoba Travels acts as an agent for hotels, transport and other suppliers and is not liable for loss, injury, delay or damage caused by them, by weather, strikes, or other events beyond its control.
7. Conduct. The client agrees to respect local laws, customs and the dress code at religious sites.
8. Electronic signature. By signing below, the client confirms they have read and accept the itinerary, the price and these terms, and agrees that this electronic signature is as valid as a handwritten one.`;

const fmtDate = (d, opts = { day: 'numeric', month: 'long', year: 'numeric' }) => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('en-GB', opts) : '');
const fmtDateTime = (s) => (s ? new Date(s.replace(' ', 'T')).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' }) : '');

export function formatMoney(n, currency = 'USD') {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(Number(n) || 0);
  } catch {
    return `${currency} ${(Number(n) || 0).toFixed(2)}`;
  }
}

export function nightsBetween(start, end) {
  if (!start || !end) return null;
  const n = Math.round((new Date(`${end}T00:00:00`) - new Date(`${start}T00:00:00`)) / 86400000);
  return n > 0 ? n : null;
}

/** Same arithmetic as the server (booking_total in backend/src/bookings.php). */
export function computeTotal(rooms = [], extras = []) {
  const r = rooms.reduce((s, x) => s + (Number(x.count) || 0) * (Number(x.nights) || 0) * (Number(x.rate) || 0), 0);
  const e = extras.reduce((s, x) => s + (Number(x.amount) || 0), 0);
  return Math.round((r + e) * 100) / 100;
}

function Row({ label, children }) {
  if (!children && children !== 0) return null;
  return (
    <div className="flex gap-3 py-1.5">
      <dt className="w-32 shrink-0 text-xs font-semibold uppercase tracking-[0.12em] text-navy-800/50">{label}</dt>
      <dd className="min-w-0 flex-1 text-sm text-navy-900">{children}</dd>
    </div>
  );
}

function Section({ n, title, children }) {
  return (
    <section className="break-inside-avoid-page">
      <h3 className="mb-3 flex items-baseline gap-2 border-b border-navy-900/10 pb-1.5 font-display text-xl font-semibold text-navy-900">
        <span className="text-sm text-teal">{n}.</span> {title}
      </h3>
      {children}
    </section>
  );
}

export default function AgreementDocument({ a, company = {}, signatureSlot = null }) {
  const nights = nightsBetween(a.startDate, a.endDate);
  const rooms = a.rooms || [];
  const extras = a.extras || [];
  const balance = Math.max(0, (Number(a.totalPrice) || 0) - (Number(a.advance) || 0));
  const roomCount = rooms.reduce((s, r) => s + (Number(r.count) || 0), 0);
  const travellers = [a.adults && `${a.adults} adult${a.adults > 1 ? 's' : ''}`, a.children > 0 && `${a.children} child${a.children > 1 ? 'ren' : ''}`].filter(Boolean).join(', ');
  const s = a.signed;

  return (
    <article className="agreement-doc mx-auto w-full max-w-3xl bg-white px-5 py-8 text-navy-900 sm:px-10 sm:py-12 print:max-w-none print:p-0">
      {/* Letterhead */}
      <header className="flex flex-col gap-4 border-b-2 border-navy-900 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-3">
          <img src="/brand/sasoba-peacock.png" alt="" className="h-14 w-auto print:h-12" />
          <div className="leading-tight">
            <p className="font-brand text-xl font-extrabold text-navy-900">Sasoba Travels</p>
            <p className="text-[11px] text-navy-800/60">{[company.address, company.phone, company.email].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-teal">Tour Agreement</p>
          <p className="font-mono text-sm font-semibold">{a.reference}</p>
          <p className="text-xs text-navy-800/60">Issued {fmtDate(a.createdAt)}</p>
        </div>
      </header>

      <p className="mt-6 text-sm leading-relaxed text-navy-800/80">
        This agreement is made between <strong className="text-navy-900">Sasoba Travels</strong> (“the Company”) and{' '}
        <strong className="text-navy-900">{a.clientName}</strong> (“the Client”) for the tour described below.
      </p>

      <div className="mt-8 space-y-8">
        <Section n={1} title="Client details">
          <dl className="grid sm:grid-cols-2 sm:gap-x-8">
            <Row label="Name">{a.clientName}</Row>
            <Row label="Country">{a.country}</Row>
            <Row label="Telephone">{a.phone}</Row>
            <Row label="Email">{a.email}</Row>
            <Row label="Travellers">{travellers}</Row>
          </dl>
        </Section>

        <Section n={2} title="Tour package">
          <dl className="grid sm:grid-cols-2 sm:gap-x-8">
            <div className="sm:col-span-2">
              <Row label="Package">
                <span className="font-semibold">{a.packageName}</span>
              </Row>
            </div>
            <Row label="Arrival">{fmtDate(a.startDate)}</Row>
            <Row label="Departure">{fmtDate(a.endDate)}</Row>
            <Row label="Duration">{nights ? `${nights + 1} days / ${nights} nights` : null}</Row>
            <Row label="Rooms">{roomCount ? `${roomCount} room${roomCount > 1 ? 's' : ''}` : null}</Row>
          </dl>
        </Section>

        <Section n={3} title="Accommodation and price">
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[30rem] text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-[0.12em] text-navy-800/50">
                  <th className="px-1 py-2 font-semibold">Description</th>
                  <th className="px-1 py-2 text-center font-semibold">Rooms</th>
                  <th className="px-1 py-2 text-center font-semibold">Nights</th>
                  <th className="px-1 py-2 text-right font-semibold">Rate / night</th>
                  <th className="px-1 py-2 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-900/10 border-y border-navy-900/10">
                {rooms.map((r, i) => (
                  <tr key={`r${i}`}>
                    <td className="px-1 py-2.5">{r.type}</td>
                    <td className="px-1 py-2.5 text-center">{r.count}</td>
                    <td className="px-1 py-2.5 text-center">{r.nights}</td>
                    <td className="px-1 py-2.5 text-right tabular-nums">{formatMoney(r.rate, a.currency)}</td>
                    <td className="px-1 py-2.5 text-right tabular-nums">{formatMoney(r.count * r.nights * r.rate, a.currency)}</td>
                  </tr>
                ))}
                {extras.map((x, i) => (
                  <tr key={`x${i}`}>
                    <td className="px-1 py-2.5" colSpan={4}>
                      {x.label}
                    </td>
                    <td className="px-1 py-2.5 text-right tabular-nums">{formatMoney(x.amount, a.currency)}</td>
                  </tr>
                ))}
                {rooms.length + extras.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-1 py-3 text-navy-800/50">
                      Package price as agreed.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className="font-semibold">
                  <td className="px-1 pt-3" colSpan={4}>
                    Total price
                  </td>
                  <td className="px-1 pt-3 text-right font-display text-xl tabular-nums">{formatMoney(a.totalPrice, a.currency)}</td>
                </tr>
                {a.advance > 0 && (
                  <>
                    <tr className="text-navy-800/70">
                      <td className="px-1 pt-1" colSpan={4}>
                        Advance payment
                      </td>
                      <td className="px-1 pt-1 text-right tabular-nums">{formatMoney(a.advance, a.currency)}</td>
                    </tr>
                    <tr className="text-navy-800/70">
                      <td className="px-1 pt-1" colSpan={4}>
                        Balance due
                      </td>
                      <td className="px-1 pt-1 text-right tabular-nums">{formatMoney(balance, a.currency)}</td>
                    </tr>
                  </>
                )}
              </tfoot>
            </table>
          </div>
        </Section>

        {a.inclusions?.trim() && (
          <Section n={4} title="The price includes">
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-navy-800/85">
              {a.inclusions
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean)
                .map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
            </ul>
          </Section>
        )}

        {a.terms?.trim() && (
          <Section n={a.inclusions?.trim() ? 5 : 4} title="Terms and conditions">
            <div className="space-y-2 text-[13px] leading-relaxed text-navy-800/85">
              {a.terms
                .split('\n')
                .filter((l) => l.trim())
                .map((l, i) => (
                  <p key={i}>{l}</p>
                ))}
            </div>
          </Section>
        )}

        {/* Signatures */}
        <section className="break-inside-avoid-page pt-2">
          <div className="grid gap-8 sm:grid-cols-2 print:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-navy-800/50">For Sasoba Travels</p>
              <div className="mt-2 flex h-24 items-end border-b border-navy-900/40 pb-2">
                <p className="font-display text-2xl italic text-navy-900">Sasoba Travels</p>
              </div>
              <p className="mt-1.5 text-xs text-navy-800/60">Issued {fmtDate(a.createdAt)}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-navy-800/50">Client signature</p>
              {s ? (
                <>
                  <div className="mt-2 flex h-24 items-end border-b border-navy-900/40">
                    <img src={s.signature} alt={`Signature of ${s.signerName}`} className="max-h-24 w-auto" />
                  </div>
                  <p className="mt-1.5 text-sm font-semibold">{s.signerName}</p>
                  <p className="text-xs text-navy-800/60">Signed electronically on {fmtDateTime(s.signedAt)}</p>
                </>
              ) : (
                signatureSlot || <div className="mt-2 h-24 border-b border-navy-900/40" />
              )}
            </div>
          </div>
          {s && (
            <p className="mt-6 rounded-xl bg-cream/70 p-3 font-mono text-[10px] leading-relaxed break-all text-navy-800/55 print:bg-transparent print:p-0">
              Electronic signature record · Ref {a.reference} · Signed {s.signedAt} (server time){s.ip ? ` · IP ${s.ip}` : ''} · Document SHA-256 {s.documentHash}
            </p>
          )}
        </section>
      </div>
    </article>
  );
}
