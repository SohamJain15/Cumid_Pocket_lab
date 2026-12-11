import { useId, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { getCover } from '@/data/covers';
import { getInk, getStamp } from '@/data/stamps';
import { CHECKOUT, PRODUCT } from '@/data/product';
import { formatINR, priceFor } from '@/lib/pricing';
import { buildOrderMessage, isValidName, isValidPin, whatsappUrl } from '@/lib/whatsapp';
import { useLab } from '@/store/useLab';
import { ChapterMark, Note, Tape } from '@/components/ui/Paper';
import { Magnetic, TactileButton } from '@/components/ui/Tactile';
import { toast } from '@/components/ui/Toast';
import { DownloadIcon } from '@/components/ui/Icons';
import { downloadPage } from '@/lib/download';

type Step = 'details' | 'review' | 'sent';

export default function OrderDesk() {
  const s = useLab();
  const cover = getCover(s.coverId);
  const price = priceFor(s.qty);
  const [step, setStep] = useState<Step>('details');
  const [touched, setTouched] = useState(false);
  const id = useId();

  const errors = {
    name: isValidName(s.customerName) ? '' : 'Please enter your name (2–40 characters).',
    pin: isValidPin(s.pinCode) ? '' : 'Enter a valid 6-digit Indian PIN code.',
  };
  const valid = !errors.name && !errors.pin;

  const message = useMemo(
    () =>
      buildOrderMessage({
        coverId: s.coverId,
        qty: s.qty,
        customerName: s.customerName,
        pinCode: s.pinCode,
        dedicationName: s.dedicationName,
        stamp: s.impression,
        doodle: s.doodle.length > 0,
      }),
    [s.coverId, s.qty, s.customerName, s.pinCode, s.dedicationName, s.impression, s.doodle.length],
  );

  const savePage = async () => {
    try {
      await downloadPage({ dedicationName: s.dedicationName, handwriting: s.handwriting, impression: s.impression, doodle: s.doodle });
      toast('Your page is saved as a PNG');
    } catch {
      toast('Couldn’t save the image — try again');
    }
  };

  const onReview = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    setTouched(true);
    if (valid) setStep('review');
  };

  // any edit after review sends you back to the form
  const edit = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    if (step !== 'details') setStep('details');
  };

  return (
    <MotionConfig reducedMotion="user">
      <section id="order" aria-labelledby="order-title" className="relative scroll-mt-4 bg-butter/40 px-5 py-20 sm:px-10 lg:py-28">
        <div className="mx-auto max-w-[1600px]">
          <ChapterMark n="06" label="Order slip" />
          <h2 id="order-title" className="mt-5 max-w-[14ch] text-[clamp(2.6rem,5.4vw,4.8rem)] font-extrabold leading-[0.88] tracking-[-0.05em]">
            Happy with it? Send it over.
          </h2>
          <p className="mt-4 max-w-lg text-ink/75">
            Fill this in, check the slip, then we’ll open WhatsApp with your order typed out. CUMID confirms availability
            and payment from there.
          </p>

          <div className="mt-12 grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-20">
            {/* ---- form ---- */}
            <form onSubmit={onReview} noValidate className="space-y-8">
              <Field label="Your name" id={`${id}-name`} error={touched ? errors.name : ''}>
                <input
                  id={`${id}-name`}
                  value={s.customerName}
                  onChange={(e) => edit(s.setCustomerName)(e.target.value)}
                  autoComplete="name"
                  required
                  aria-invalid={touched && !!errors.name}
                  aria-describedby={`${id}-name-err`}
                  className="w-full border-0 border-b-2 border-ink/40 bg-transparent py-2 text-xl outline-none placeholder:text-ink/30 focus:border-ink"
                  placeholder="Full name"
                />
              </Field>

              <div className="grid gap-8 sm:grid-cols-2">
                <Field label="Delivery PIN code" id={`${id}-pin`} error={touched ? errors.pin : ''}>
                  <input
                    id={`${id}-pin`}
                    value={s.pinCode}
                    onChange={(e) => edit(s.setPinCode)(e.target.value)}
                    inputMode="numeric"
                    autoComplete="postal-code"
                    pattern="[1-9][0-9]{5}"
                    maxLength={6}
                    required
                    aria-invalid={touched && !!errors.pin}
                    aria-describedby={`${id}-pin-err`}
                    className="w-full border-0 border-b-2 border-ink/40 bg-transparent py-2 font-display text-xl tracking-[0.2em] tabular-nums outline-none placeholder:text-ink/25 focus:border-ink"
                    placeholder="560001"
                  />
                </Field>

                <div>
                  <span id={`${id}-qty`} className="block text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/60">
                    Quantity
                  </span>
                  <div role="group" aria-labelledby={`${id}-qty`} className="mt-2 inline-flex items-center rounded-[10px] bg-paper ring-1 ring-ink/70">
                    <QtyBtn label="Decrease quantity" disabled={s.qty <= PRODUCT.minQty} onClick={() => edit(s.setQty)(s.qty - 1)}>
                      −
                    </QtyBtn>
                    <output aria-live="polite" className="w-12 text-center font-display text-xl font-bold tabular-nums">
                      {s.qty}
                    </output>
                    <QtyBtn label="Increase quantity" disabled={s.qty >= PRODUCT.maxQty} onClick={() => edit(s.setQty)(s.qty + 1)}>
                      +
                    </QtyBtn>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                {step === 'details' ? (
                  <Magnetic>
                    <TactileButton type="submit">Review my slip →</TactileButton>
                  </Magnetic>
                ) : (
                  <>
                    <Magnetic>
                      <motion.a
                        href={whatsappUrl(message)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setStep('sent')}
                        whileTap={{ y: 3, boxShadow: '0 0 0 0 #1a5c33' }}
                        className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-[#1f7a44] px-5 py-2.5 font-semibold text-white shadow-[0_3px_0_0_#11502b] focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
                      >
                        <WaIcon /> Continue to WhatsApp
                      </motion.a>
                    </Magnetic>
                    <TactileButton variant="ghost" onClick={() => setStep('details')}>
                      Edit details
                    </TactileButton>
                  </>
                )}
              </div>

              <AnimatePresence>
                {step === 'sent' && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="status"
                    className="max-w-lg rounded-[6px] border border-ink/25 bg-paper p-4 text-sm"
                  >
                    <p className="font-semibold">WhatsApp should now be open with your message.</p>
                    <p className="mt-1 text-ink/70">
                      Nothing is ordered or paid yet — your preorder is confirmed only after CUMID replies and verifies
                      payment. Didn’t open? Message {CHECKOUT.whatsappDisplay} directly.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {step !== 'details' && (
                <details className="max-w-lg text-sm text-ink/70">
                  <summary className="cursor-pointer font-medium text-ink">See the message we’ll send</summary>
                  <pre className="mt-3 whitespace-pre-wrap [overflow-wrap:anywhere] rounded-[6px] bg-paper p-4 font-sans text-[13px] leading-relaxed">{message}</pre>
                </details>
              )}

              <ul className="max-w-lg space-y-1.5 border-t border-dashed border-ink/30 pt-5 text-xs text-ink/65">
                <li>{PRODUCT.deliveryNote}</li>
                <li>
                  Confirmed format: {PRODUCT.confirmedSpecs.join(' · ')}. {PRODUCT.unconfirmedSpecsNote}
                </li>
                <li>Names and stamps are a digital preview, sent only as a note.</li>
              </ul>
            </form>

            {/* ---- receipt ---- */}
            <div className="relative mx-auto w-full max-w-md lg:mx-0">
              <Tape className="-top-3 left-1/2 z-10 -translate-x-1/2 -rotate-2" />
                {/* a paper plane takes off from the slip when the order goes to WhatsApp */}
                <AnimatePresence>
                  {step === 'sent' && (
                    <motion.svg
                      key="plane"
                      viewBox="0 0 48 48"
                      className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-14 w-14 text-ink"
                      initial={{ x: -20, y: 0, rotate: -10, opacity: 0, scale: 0.6 }}
                      animate={{ x: [-20, 60, 240, 520], y: [0, -40, -160, -420], rotate: [-10, -20, -28, -34], opacity: [0, 1, 1, 0], scale: [0.6, 1, 1, 0.8] }}
                      transition={{ duration: 1.6, ease: 'easeIn' }}
                      aria-hidden="true"
                    >
                      <path d="M4 24L44 6 32 42 22 28 4 24z" fill="#FAF6F1" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                      <path d="M22 28L44 6M22 28l-2 12 6-8" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="none" />
                    </motion.svg>
                  )}
                </AnimatePresence>

              <motion.div layout className="perforated relative rotate-[1.2deg] bg-paper px-6 pb-8 pt-9 shadow-[0_26px_40px_-28px_rgba(48,42,53,0.8)] sm:px-8">
                <p className="text-center font-display text-sm font-bold uppercase tracking-[0.3em]">CUMID · Order slip</p>
                <p className="mt-1 text-center text-[11px] text-ink/55">Pocket Lab preview · not an invoice</p>

                <div className="mt-6 flex items-center gap-4 border-y border-dashed border-ink/30 py-4">
                  <img src={cover.src} alt={`${cover.name} cover`} className="h-20 w-20 shrink-0 rounded-[3px] object-cover shadow" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/55">Cover</p>
                    <p className="truncate font-display text-xl font-bold leading-tight">{cover.name}</p>
                    <a href="#covers" className="text-xs underline decoration-ink/30 underline-offset-2">change</a>
                  </div>
                </div>

                <dl className="mt-4 space-y-2.5 text-sm">
                  <Row k="Belongs to">
                    {s.dedicationName.trim() ? <span className="font-hand text-xl leading-none">{s.dedicationName}</span> : <a href="#dedication" className="text-ink/50 underline decoration-ink/25 underline-offset-2">add a name</a>}
                  </Row>
                  <Row k="Stamp">
                    {s.impression ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: getInk(s.impression.inkId).hex }} />
                        {getStamp(s.impression.stampId).label}
                      </span>
                    ) : (
                      <a href="#stamps" className="text-ink/50 underline decoration-ink/25 underline-offset-2">none yet</a>
                    )}
                  </Row>
                  <Row k="Doodle">
                    {s.doodle.length ? (
                      <span>added ✓</span>
                    ) : (
                      <a href="#doodle" className="text-ink/50 underline decoration-ink/25 underline-offset-2">add one</a>
                    )}
                  </Row>
                  <Row k="Quantity">{price.qty}</Row>
                  <Row k={`Diary × ${price.qty}`}>
                    {formatINR(price.subtotal)}
                  </Row>
                  <Row k="Shipping (per order)">{formatINR(price.shipping)}</Row>
                </dl>
                <div className="mt-4 flex items-baseline justify-between border-t-2 border-ink pt-3">
                  <span className="text-sm font-semibold uppercase tracking-[0.18em]">Total</span>
                  <motion.span key={price.total} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-display text-3xl font-extrabold tabular-nums">
                    {formatINR(price.total)}
                  </motion.span>
                </div>
                <p className="mt-1 text-right text-xs text-ink/55">
                  You save {formatINR(price.savings)} vs MRP {formatINR(PRODUCT.mrp)}/diary
                </p>

                <AnimatePresence>
                  {step !== 'details' && (
                    <motion.span
                      initial={{ scale: 1.6, opacity: 0, rotate: -24 }}
                      animate={{ scale: 1, opacity: 0.85, rotate: -14 }}
                      exit={{ opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 16 }}
                      className="pointer-events-none absolute right-5 top-20 rounded-[6px] border-[3px] border-rubber px-3 py-1 font-display text-lg font-extrabold uppercase tracking-wider text-rubber mix-blend-multiply"
                      aria-hidden="true"
                    >
                      Checked ✓
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
              {(s.dedicationName.trim() || s.impression || s.doodle.length > 0) && (
                <div className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
                  <TactileButton variant="paper" onClick={savePage}>
                    <DownloadIcon /> Download my page
                  </TactileButton>
                  <span className="text-xs text-ink/60">attach it in WhatsApp so CUMID sees your idea</span>
                </div>
              )}
              <Note className="mt-6 block rotate-[-1.5deg] text-center text-ink/60">prices from cumid.store · rechecked before launch</Note>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}

function Field({ label, id, error, children }: { label: string; id: string; error: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/60">
        {label}
      </label>
      {children}
      <p id={`${id}-err`} className="mt-1.5 min-h-[1.1rem] text-xs font-medium text-rubber" aria-live="polite">
        {error}
      </p>
    </div>
  );
}

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="shrink-0 text-ink/60">{k}</dt>
      {/* min-w-0 + anywhere-wrap: a long name wraps inside the slip instead of pushing the prices off-screen */}
      <dd className="min-w-0 text-right font-medium tabular-nums [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

function QtyBtn({ children, label, ...rest }: { children: ReactNode; label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      whileTap={{ scale: 0.85 }}
      className="grid h-11 w-11 place-items-center text-xl font-bold disabled:opacity-30"
      {...rest}
    >
      {children}
    </motion.button>
  );
}

function WaIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z" />
    </svg>
  );
}
