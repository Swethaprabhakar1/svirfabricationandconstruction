import { useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Instagram,
  Loader2,
  MessageCircle,
} from 'lucide-react';
import {
  SERVICE_OPTIONS,
  getInstagramDmUrl,
  getWhatsAppUrl,
} from '../data/company';
import {
  ENQUIRY_LIMITS,
  enquiryFormSchema,
  generateReferenceId,
  type EnquiryFormValues,
} from '../lib/enquirySchema';
import {
  saveEnquiryToFirestore,
  type ServerEnquiryResponse,
} from '../lib/enquiries';

type FieldErrors = Partial<Record<keyof EnquiryFormValues, string>>;

interface SubmissionOutcome {
  referenceId: string;
  savedToDatabase: boolean;
  enquiryText: string;
}

const INITIAL_VALUES: EnquiryFormValues = {
  fullName: '',
  phone: '',
  projectLocation: '',
  serviceRequired: '',
  projectDescription: '',
};

async function copyText(text: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function EnquiryForm() {
  const [values, setValues] = useState<EnquiryFormValues>(INITIAL_VALUES);
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [outcome, setOutcome] = useState<SubmissionOutcome | null>(null);
  const [copied, setCopied] = useState(false);

  const startedAtRef = useRef<number>(Date.now());
  const lastSubmitRef = useRef<{ key: string; at: number } | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const updateField = <K extends keyof EnquiryFormValues>(
    field: K,
    value: EnquiryFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (formError) setFormError(null);
  };

  const triggerCopy = async (text: string) => {
    const ok = await copyText(text);
    if (!ok) return false;
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 3000);
    return true;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    const parsed = enquiryFormSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof EnquiryFormValues | undefined;
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      setFormError('Please fill in all required fields correctly.');
      return;
    }

    if (honeypot.trim().length > 0) {
      setFormError('Unable to submit the form. Please refresh and try again.');
      return;
    }

    const clean = parsed.data;
    const dedupeKey = `${clean.fullName}|${clean.phone.replace(/\D/g, '')}|${clean.serviceRequired}|${clean.projectDescription.slice(0, 120)}`.toLowerCase();
    if (
      lastSubmitRef.current &&
      lastSubmitRef.current.key === dedupeKey &&
      Date.now() - lastSubmitRef.current.at < 60_000
    ) {
      setFormError('You already prepared this enquiry a moment ago.');
      return;
    }

    const referenceId = generateReferenceId();
    const enquiryText = [
      'Hello SVIR Fabrication, I would like to enquire about a project.',
      `Reference: ${referenceId}`,
      `Name: ${clean.fullName}`,
      `Mobile: ${clean.phone}`,
      `Location: ${clean.projectLocation}`,
      `Service: ${clean.serviceRequired}`,
      `Details: ${clean.projectDescription}`,
    ].join('\n');

    setIsSubmitting(true);
    setErrors({});

    // Attempt clipboard copy before awaiting so user-gesture activation stays fresh
    const initialCopyPromise = copyText(enquiryText);

    let rejectionMessage: string | null = null;
    try {
      const response = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceId,
          idempotencyKey: referenceId,
          startedAt: String(startedAtRef.current),
          website: honeypot,
          ...clean,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | ServerEnquiryResponse
        | null;

      if (response.status === 400 || response.status === 409 || response.status === 429) {
        if (data?.fieldErrors) setErrors(data.fieldErrors as FieldErrors);
        rejectionMessage = data?.message || 'Please check your details and try again.';
      }
    } catch {
      // Proceed so visitors can still send their enquiry on Instagram or WhatsApp
    }

    if (rejectionMessage) {
      setIsSubmitting(false);
      setFormError(rejectionMessage);
      return;
    }

    let savedToDatabase = false;
    try {
      await saveEnquiryToFirestore({ referenceId, values: clean });
      savedToDatabase = true;
    } catch {
      savedToDatabase = false;
    }

    const copiedOnSubmit = await initialCopyPromise;
    setCopied(copiedOnSubmit);
    setIsSubmitting(false);
    lastSubmitRef.current = { key: dedupeKey, at: Date.now() };

    setOutcome({
      referenceId,
      savedToDatabase,
      enquiryText,
    });

    setValues(INITIAL_VALUES);
    startedAtRef.current = Date.now();
    window.setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  };

  if (outcome) {
    return (
      <div
        ref={resultRef}
        role="status"
        aria-live="polite"
        className="bg-white border border-[#111315] p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-start gap-3.5">
          <CheckCircle2
            className="w-6 h-6 text-[#15803D] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1.5">
            <h3 className="text-xl font-bold text-[#111315]">
              Enquiry Ready — Send to Us
            </h3>
            <p className="text-xs font-mono text-[#6B7280] tabular-nums">
              Reference: {outcome.referenceId}
              {outcome.savedToDatabase ? ' · Saved' : ''}
            </p>
            <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
              {copied
                ? 'Your message has been copied. Choose Instagram (preferred) and paste to send, or choose WhatsApp with your message already filled in.'
                : 'Copy your message below, then choose Instagram (preferred) and paste to send — or choose WhatsApp with your message already filled in.'}
            </p>
          </div>
        </div>

        {/* 1st preference: Instagram, 2nd preference: WhatsApp */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <a
            href={getInstagramDmUrl()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => void triggerCopy(outcome.enquiryText)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm sm:text-base font-semibold bg-[#F97316] text-[#111315] rounded-sm hover:bg-[#EA580C] transition-colors whitespace-nowrap"
          >
            <Instagram className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Send on Instagram</span>
            <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>

          <a
            href={getWhatsAppUrl(outcome.enquiryText)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm sm:text-base font-semibold bg-[#15803D] text-white rounded-sm hover:bg-[#166534] transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Send on WhatsApp</span>
            <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
        </div>

        <p className="text-xs text-[#6B7280]">
          1st preference: Instagram (@svir_fabrication — paste message after opening). 2nd
          preference: WhatsApp (message is pre-filled).
        </p>

        {/* Formatted message preview with Copy button */}
        <div className="bg-[#F9FAFB] border border-[#E5E7EB] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#111315]">Your Message</span>
            <button
              type="button"
              onClick={() => void triggerCopy(outcome.enquiryText)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-white border border-[#D1D5DB] text-[#111315] rounded-sm hover:border-[#111315] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Message</span>
                </>
              )}
            </button>
          </div>
          <pre className="text-xs sm:text-sm text-[#374151] whitespace-pre-wrap font-sans leading-relaxed m-0">
            {outcome.enquiryText}
          </pre>
        </div>

        <div>
          <button
            type="button"
            onClick={() => {
              setOutcome(null);
              setCopied(false);
            }}
            className="text-sm font-medium text-[#4B5563] hover:text-[#111315] underline underline-offset-4 cursor-pointer"
          >
            Send Another Enquiry
          </button>
        </div>
      </div>
    );
  }

  const fieldClass = (name: keyof FieldErrors) =>
    `w-full px-3.5 py-2.5 text-sm sm:text-[15px] text-[#111315] bg-white border rounded-sm placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111315] focus:ring-1 focus:ring-[#111315] ${
      errors[name] ? 'border-[#B91C1C]' : 'border-[#D1D5DB]'
    }`;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-[#F9FAFB] border border-[#E5E7EB] p-6 sm:p-8 space-y-5"
    >
      {/* Hidden anti-spam field */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="enquiry-website">Website</label>
        <input
          id="enquiry-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 border border-[#B91C1C] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label
            htmlFor="enquiry-name"
            className="block text-sm font-medium text-[#111315] mb-1.5"
          >
            Name <span className="text-[#B91C1C]">*</span>
          </label>
          <input
            id="enquiry-name"
            name="fullName"
            type="text"
            autoComplete="name"
            required
            maxLength={ENQUIRY_LIMITS.fullNameMax}
            value={values.fullName}
            onChange={(e) => updateField('fullName', e.target.value)}
            placeholder="Your full name"
            className={fieldClass('fullName')}
          />
          {errors.fullName && (
            <p className="mt-1 text-xs text-[#B91C1C]">{errors.fullName}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="enquiry-phone"
            className="block text-sm font-medium text-[#111315] mb-1.5"
          >
            Mobile Number <span className="text-[#B91C1C]">*</span>
          </label>
          <input
            id="enquiry-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            maxLength={ENQUIRY_LIMITS.phoneMax}
            value={values.phone}
            onChange={(e) => updateField('phone', e.target.value)}
            placeholder="+91 98765 43210"
            className={fieldClass('phone')}
          />
          {errors.phone && <p className="mt-1 text-xs text-[#B91C1C]">{errors.phone}</p>}
        </div>

        <div>
          <label
            htmlFor="enquiry-location"
            className="block text-sm font-medium text-[#111315] mb-1.5"
          >
            Location <span className="text-[#B91C1C]">*</span>
          </label>
          <input
            id="enquiry-location"
            name="projectLocation"
            type="text"
            required
            maxLength={ENQUIRY_LIMITS.projectLocationMax}
            value={values.projectLocation}
            onChange={(e) => updateField('projectLocation', e.target.value)}
            placeholder="e.g. T. Nagar, Chennai"
            className={fieldClass('projectLocation')}
          />
          {errors.projectLocation && (
            <p className="mt-1 text-xs text-[#B91C1C]">{errors.projectLocation}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="enquiry-service"
            className="block text-sm font-medium text-[#111315] mb-1.5"
          >
            Service Required <span className="text-[#B91C1C]">*</span>
          </label>
          <select
            id="enquiry-service"
            name="serviceRequired"
            required
            value={values.serviceRequired}
            onChange={(e) => updateField('serviceRequired', e.target.value)}
            className={fieldClass('serviceRequired')}
          >
            <option value="">Select a service</option>
            {SERVICE_OPTIONS.map((service) => (
              <option key={service} value={service}>
                {service}
              </option>
            ))}
          </select>
          {errors.serviceRequired && (
            <p className="mt-1 text-xs text-[#B91C1C]">{errors.serviceRequired}</p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="enquiry-details"
          className="block text-sm font-medium text-[#111315] mb-1.5"
        >
          Project Details <span className="text-[#B91C1C]">*</span>
        </label>
        <textarea
          id="enquiry-details"
          name="projectDescription"
          rows={4}
          required
          maxLength={ENQUIRY_LIMITS.projectDescriptionMax}
          value={values.projectDescription}
          onChange={(e) => updateField('projectDescription', e.target.value)}
          placeholder="Share what you need, approximate size, and when you plan to start."
          className={`${fieldClass('projectDescription')} resize-y min-h-[110px]`}
        />
        {errors.projectDescription && (
          <p className="mt-1 text-xs text-[#B91C1C]">{errors.projectDescription}</p>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 text-sm sm:text-base font-semibold bg-[#F97316] text-[#111315] rounded-sm hover:bg-[#EA580C] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Preparing...</span>
            </>
          ) : (
            <span>Submit Enquiry</span>
          )}
        </button>
        <p className="text-xs text-[#6B7280]">
          Send via Instagram (preferred) or WhatsApp
        </p>
      </div>
    </form>
  );
}
