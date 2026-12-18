import { Instagram, MessageCircle } from 'lucide-react';
import { getInstagramDmUrl, getWhatsAppUrl } from '../data/company';

export function FloatingActions() {
  return (
    <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-2.5">
      <a
        href={getInstagramDmUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Message SVIR Fabrication on Instagram (preferred)"
        className="h-11 px-3.5 inline-flex items-center gap-2 bg-[#111315] border border-[#F97316] text-white font-semibold text-sm rounded-sm shadow-lg hover:bg-[#F97316] hover:text-[#111315] transition-colors whitespace-nowrap"
      >
        <Instagram className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Instagram</span>
      </a>
      <a
        href={getWhatsAppUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with SVIR Fabrication on WhatsApp"
        className="h-11 px-3.5 inline-flex items-center gap-2 bg-[#15803D] text-white font-semibold text-sm rounded-sm shadow-lg hover:bg-[#166534] transition-colors whitespace-nowrap"
      >
        <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </div>
  );
}
