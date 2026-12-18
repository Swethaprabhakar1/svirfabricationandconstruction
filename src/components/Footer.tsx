import { Link } from 'react-router-dom';
import { Instagram } from 'lucide-react';
import { COMPANY } from '../data/company';
import { BrandMark } from './BrandMark';

export function Footer() {
  return (
    <footer className="bg-[#111315] text-white border-t border-[#2C3138]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-8 border-b border-[#2C3138]">
          <div className="space-y-3">
            <Link
              to="/#home"
              className="inline-flex items-center gap-3 text-white font-display font-bold text-lg tracking-tight"
              aria-label="SVIR FABRICATION Home"
            >
              <BrandMark size="md" surface="dark" decorative />
            </Link>
            <p className="text-sm text-[#9CA3AF]">
              {COMPANY.name} · {COMPANY.location}
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-6 text-sm text-[#D1D5DB]"
          >
            <Link to="/#home" className="hover:text-white transition-colors">
              Home
            </Link>
            <Link to="/#about" className="hover:text-white transition-colors">
              About
            </Link>
            <Link to="/#projects" className="hover:text-white transition-colors">
              Projects
            </Link>
            <Link to="/#contact" className="hover:text-white transition-colors">
              Contact
            </Link>
            <a
              href={COMPANY.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#FB923C] hover:text-white transition-colors"
            >
              <Instagram className="w-4 h-4" aria-hidden="true" />
              <span>{COMPANY.instagramHandle}</span>
            </a>
          </nav>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#9CA3AF]">
          <p>{COMPANY.copyright}</p>
          <div className="flex flex-wrap items-center gap-5">
            <a href={COMPANY.phoneHref} className="font-mono tabular-nums hover:text-white">
              {COMPANY.phoneDisplay}
            </a>
            <a href={`mailto:${COMPANY.email}`} className="hover:text-white">
              {COMPANY.email}
            </a>
            <Link to="/admin" className="hover:text-white transition-colors">
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
