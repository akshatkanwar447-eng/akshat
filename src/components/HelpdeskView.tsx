import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Headphones,
  Link2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { ALL_MODELS, HELPDESK_DISPLAY_PHONE, HELPDESK_PHONE } from '../data/catalog';
import type { OwnerLinkSettings, SupportTicket } from '../types/store';

interface HelpdeskViewProps {
  ownerLink: OwnerLinkSettings;
}

function getSafeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export function HelpdeskView({ ownerLink }: HelpdeskViewProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deviceModel, setDeviceModel] = useState(ALL_MODELS[0]);
  const [topic, setTopic] = useState('Screen / Combo Replacement');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [latestTicket, setLatestTicket] = useState<SupportTicket | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  useEffect(() => {
    const loadTickets = async () => {
      try {
        const res = await fetch('/api/helpdesk');
        if (!res.ok) return;
        const data = (await res.json()) as { tickets?: SupportTicket[] };
        if (Array.isArray(data.tickets)) {
          setTickets(data.tickets);
        }
      } catch {
        // Ignore
      }
    };
    void loadTickets();
  }, []);

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(HELPDESK_PHONE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!customerName.trim() || !phone.trim() || !message.trim()) {
      setErrorMsg('Please enter your name, mobile number, and how our Shimla team can help.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/helpdesk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          phone,
          deviceModel,
          topic,
          message,
        }),
      });
      const data = (await res.json()) as { ticket?: SupportTicket; error?: string };
      if (!res.ok || !data.ticket) {
        setErrorMsg(data.error ?? 'Could not submit support request.');
        return;
      }
      setLatestTicket(data.ticket);
      setTickets((prev) => [data.ticket!, ...prev]);
      setMessage('');
    } catch {
      setErrorMsg('Network error submitting helpdesk ticket. Please call 7807001164 directly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-10">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-medium text-slate-500">
          Criftix Customer Care · Direct Workshop Desk
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-slate-900">
          Helpdesk &amp; Customer Support
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
          Need urgent part compatibility checks, rider ETA updates, warranty claims, or software
          recovery advice in Shimla? Call our customer support desk directly or queue a callback.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Direct Call Card & Desk Details */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-teal-50 text-teal-700">
              <Headphones className="h-5 w-5" />
            </div>

            <div className="mt-4 text-xs font-medium text-slate-500">
              Criftix Customer Support Helpline
            </div>
            <div className="mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums text-slate-900">
              {HELPDESK_PHONE}
            </div>
            <div className="mt-0.5 font-mono text-xs text-slate-500">{HELPDESK_DISPLAY_PHONE}</div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a
                href={`tel:${HELPDESK_PHONE}`}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
              >
                <Phone className="h-4 w-4" />
                <span>Call 7807001164</span>
              </a>

              <button
                type="button"
                onClick={() => void handleCopyNumber()}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-teal-700" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-slate-500" />
                    <span>Copy Number</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-6 space-y-2.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                <span>Open Daily: 8:30 AM – 9:00 PM IST (All 7 Days)</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                <span>Central Shimla Hub: Near Scandal Point / Cart Road, Shimla 171001</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-teal-700">Direct Store Link</div>
                <h2 className="mt-0.5 font-display text-base font-semibold text-slate-900">
                  {ownerLink.ownerLabel || 'Criftix Owner'}
                </h2>
                <p className="text-xs text-slate-500">
                  {ownerLink.businessRole || 'Criftix · Authorized Owner'}
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-teal-700">
                <Link2 className="h-4 w-4" />
              </div>
            </div>

            {ownerLink.note && (
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{ownerLink.note}</p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {ownerLink.phone && (
                <a
                  href={`tel:${ownerLink.phone}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <Phone className="h-3.5 w-3.5 text-teal-700" />
                  <span>Call Owner ({ownerLink.phone})</span>
                </a>
              )}
              {ownerLink.whatsapp.replace(/\D/g, '').length >= 7 && (
                <a
                  href={`https://wa.me/${ownerLink.whatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp Criftix</span>
                </a>
              )}
              {ownerLink.email && (
                <a
                  href={`mailto:${ownerLink.email}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <Mail className="h-3.5 w-3.5 text-slate-600" />
                  <span>Email Owner</span>
                </a>
              )}
              {getSafeExternalUrl(ownerLink.externalUrl) && (
                <a
                  href={getSafeExternalUrl(ownerLink.externalUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open Criftix Store</span>
                </a>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Common Support Resolutions
            </h2>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600">
              <li>
                <span className="font-semibold text-slate-900">Out-of-stock parts:</span> Call{' '}
                <span className="font-mono font-semibold text-slate-900">{HELPDESK_PHONE}</span> to
                reserve an OEM screen or battery arriving in our next morning dispatch.
              </li>
              <li>
                <span className="font-semibold text-slate-900">Live rider ETA:</span> Share your
                order reference (SF-xxxx) on the helpline for direct coordination with your Shimla
                technician.
              </li>
              <li>
                <span className="font-semibold text-slate-900">6-Month Warranty Claims:</span> Free
                doorstep inspection if a replaced display, combo, or battery shows any defect.
              </li>
            </ul>
          </div>
        </div>

        {/* Right: Callback & Ticket Form */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Request a Callback or Raise a Support Ticket
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Our Shimla support coordinator will call you back from {HELPDESK_PHONE} within 15
              minutes.
            </p>

            {latestTicket && (
              <div className="mt-4 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-slate-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <div>
                  <span className="font-semibold">Ticket {latestTicket.ticketId} queued.</span>{' '}
                  Support team will call {latestTicket.phone} shortly. For immediate assistance,
                  dial <span className="font-mono font-semibold">{HELPDESK_PHONE}</span>.
                </div>
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="help-name"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Your Name
                  </label>
                  <input
                    id="help-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your full name"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="help-phone"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Callback Mobile Number
                  </label>
                  <input
                    id="help-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98160-00142"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="help-model"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Phone Model
                  </label>
                  <select
                    id="help-model"
                    value={deviceModel}
                    onChange={(e) => setDeviceModel(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                  >
                    {ALL_MODELS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                    <option value="Other Smartphone">Other Smartphone</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="help-topic"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Support Topic
                  </label>
                  <select
                    id="help-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                  >
                    <option value="Screen / Combo Replacement">Screen / Combo Replacement</option>
                    <option value="Battery / Charging Issue">Battery / Charging Issue</option>
                    <option value="OS Software Update / Boot-Loop">
                      OS Software Update / Boot-Loop
                    </option>
                    <option value="Rider Location / Delivery Status">
                      Rider Location / Delivery Status
                    </option>
                    <option value="Warranty / Billing Inquiry">Warranty / Billing Inquiry</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="help-message"
                  className="block text-xs font-medium text-slate-700"
                >
                  Issue Details &amp; Shimla Locality
                </label>
                <textarea
                  id="help-message"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe the repair, part needed, or delivery question..."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  required
                />
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 items-center justify-center rounded-lg bg-teal-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Support Request'}
              </button>
            </form>
          </div>

          {tickets.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Recent Helpdesk Tickets
              </h3>
              <div className="mt-3 space-y-2.5">
                {tickets.slice(0, 4).map((t) => (
                  <div
                    key={t.ticketId}
                    className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2.5 text-xs last:border-b-0 last:pb-0"
                  >
                    <div>
                      <span className="font-mono font-semibold text-slate-900">{t.ticketId}</span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span className="text-slate-700">{t.topic}</span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span className="text-slate-500">{t.deviceModel}</span>
                    </div>
                    <span className="font-medium text-teal-700 whitespace-nowrap">{t.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
