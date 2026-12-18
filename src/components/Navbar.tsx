import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Instagram, Menu, MessageCircle, Phone, X } from 'lucide-react';
import { COMPANY, getInstagramDmUrl, getWhatsAppUrl } from '../data/company';
import { BrandMark } from './BrandMark';

const NAV_LINKS = [
  { to: '/#home', label: 'Home' },
  { to: '/#about', label: 'About' },
  { to: '/#projects', label: 'Projects' },
  { to: '/#contact', label: 'Contact' },
] as const;

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40 bg-[#111315]/95 backdrop-blur-sm border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand logo & wordmark */}
        <Link
          to="/#home"
          className="flex items-center gap-2.5 sm:gap-3 text-white font-display font-bold text-sm sm:text-base tracking-tight whitespace-nowrap shrink-0"
          aria-label="SVIR FABRICATION Home"
        >
          <BrandMark size="sm" surface="dark" decorative priority />
          <span>{COMPANY.name}</span>
        </Link>

        {/* Zone 2: Simple 4-link navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="py-1 text-sm font-medium text-[#E5E7EB] hover:text-[#FB923C] transition-colors whitespace-nowrap shrink-0"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Zone 3: Single primary action (+ mobile menu toggle) */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/#contact"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold bg-[#F97316] text-[#111315] rounded-sm hover:bg-[#EA580C] transition-colors whitespace-nowrap shrink-0"
          >
            Enquire Now
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-white border border-white/20 rounded-sm hover:bg-white/10 transition-colors cursor-pointer"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div
          id="mobile-navigation"
          className="md:hidden bg-[#111315] border-t border-white/10 px-4 py-5"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-white/10">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className="py-3.5 text-base font-medium text-white hover:text-[#FB923C] transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <a
              href={getInstagramDmUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-semibold bg-[#F97316] text-[#111315] rounded-sm hover:bg-[#EA580C]"
            >
              <Instagram className="w-4 h-4" aria-hidden="true" />
              <span>Instagram</span>
            </a>
            <a
              href={getWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-semibold bg-[#15803D] text-white rounded-sm hover:bg-[#166534]"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          </div>
          <a
            href={COMPANY.phoneHref}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm text-[#D1D5DB] border border-white/15 rounded-sm hover:text-white hover:border-white"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span>Call {COMPANY.phoneDisplay}</span>
          </a>
        </div>
      )}
    </header>
  );
}
