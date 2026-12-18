import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { COMPANY } from '../data/company';

export function NotFoundPage() {
  return (
    <section className="bg-white min-h-[70vh] flex items-center">
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-24 text-center">
        <p className="font-mono text-sm text-[#C2410C] mb-2">404</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#111315] mb-4">
          Page Not Found
        </h1>
        <p className="text-base text-[#4B5563] mb-8">
          Return to the {COMPANY.shortName} homepage to view our projects or contact us.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-[#F97316] text-[#111315] rounded-sm hover:bg-[#EA580C] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
      </div>
    </section>
  );
}
