import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUpRight,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { EnquiryForm } from '../components/EnquiryForm';
import { ProjectCard } from '../components/ProjectCard';
import {
  COMPANY,
  HERO_IMAGE,
  getInstagramDmUrl,
  getMailtoUrl,
  getWhatsAppUrl,
} from '../data/company';
import { PROJECTS } from '../data/projects';
import {
  fetchProjectOverrides,
  type ProjectPhotoOverride,
} from '../lib/projectOverrides';

export function HomePage() {
  const [overrides, setOverrides] = useState<Record<string, ProjectPhotoOverride>>({});

  useEffect(() => {
    let active = true;
    fetchProjectOverrides()
      .then((map) => {
        if (active) setOverrides(map);
      })
      .catch(() => {
        // Keep default local project photos if overrides cannot be fetched
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      {/* 1. Home / Hero */}
      <section
        id="home"
        className="relative bg-[#111315] text-white overflow-hidden scroll-mt-16"
      >
        <div className="absolute inset-0">
          <img
            src={HERO_IMAGE}
            alt="Structural steel fabrication building frame"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#111315] via-[#111315]/78 to-[#111315]/55"
          />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-4 mb-7">
              <BrandMark size="lg" surface="dark" priority />
              <div className="text-sm font-medium text-[#E5E7EB]">
                <span className="block font-display font-bold tracking-tight text-white">
                  {COMPANY.name}
                </span>
                <span className="block text-[#FB923C] mt-0.5">{COMPANY.location}</span>
              </div>
            </div>

            <h1 className="text-[clamp(2.25rem,5vw,3.75rem)] font-bold leading-[1.08] tracking-[-0.025em] text-white mb-5">
              {COMPANY.heroHeading}
            </h1>

            <p className="text-lg sm:text-xl text-[#F3F4F6] font-medium leading-relaxed mb-5">
              {COMPANY.heroSubtitle}
            </p>

            <p className="text-base text-[#D1D5DB] leading-relaxed mb-9 max-w-xl">
              {COMPANY.homeIntro}
            </p>

            {/* Two main buttons + Instagram (1st) and WhatsApp (2nd) enquiry buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#projects"
                className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 text-sm sm:text-base font-semibold bg-[#F97316] text-[#111315] rounded-sm hover:bg-[#EA580C] transition-colors whitespace-nowrap"
              >
                <span>Explore Our Projects</span>
                <ArrowDown className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href="#contact"
                className="inline-flex items-center justify-center px-5 sm:px-6 py-3 text-sm sm:text-base font-semibold border border-white/60 text-white rounded-sm hover:bg-white hover:text-[#111315] transition-colors whitespace-nowrap"
              >
                Contact Us
              </a>
              <a
                href={getInstagramDmUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm sm:text-base font-semibold bg-[#1A1D21] border border-[#F97316]/70 text-white rounded-sm hover:bg-[#F97316] hover:text-[#111315] transition-colors whitespace-nowrap"
              >
                <Instagram className="w-4 h-4" aria-hidden="true" />
                <span>Instagram</span>
              </a>
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm sm:text-base font-semibold bg-[#15803D] text-white rounded-sm hover:bg-[#166534] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Our Projects — Main Section */}
      <section
        id="projects"
        className="bg-white border-b border-[#E5E7EB] scroll-mt-16"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 sm:mb-12">
            <div className="max-w-xl">
              <p className="text-sm font-semibold text-[#C2410C] mb-2">Our Work</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#111315]">
                Our Projects
              </h2>
              <p className="mt-3 text-base text-[#4B5563] leading-relaxed">
                Browse our completed fabrication and construction projects. Select any card
                to open the original post on Instagram.
              </p>
            </div>
            <a
              href={COMPANY.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111315] hover:text-[#C2410C] transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              <Instagram className="w-4 h-4" aria-hidden="true" />
              <span>Follow {COMPANY.instagramHandle}</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {PROJECTS.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                override={overrides[project.id]}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 3. About Us */}
      <section
        id="about"
        className="bg-[#F3F4F6] border-b border-[#E5E7EB] scroll-mt-16"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 items-center">
            <div className="md:col-span-7 space-y-4">
              <p className="text-sm font-semibold text-[#C2410C]">About Us</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#111315]">
                About {COMPANY.shortName}
              </h2>
              <p className="text-base sm:text-lg text-[#374151] leading-relaxed pt-1">
                {COMPANY.aboutText}
              </p>
            </div>

            <div className="md:col-span-5">
              <div className="bg-white border border-[#E5E7EB] p-7 sm:p-8 flex flex-col gap-5">
                <BrandMark size="md" surface="light" />
                <div className="border-t border-[#E5E7EB] pt-5">
                  <p className="text-xs font-medium text-[#C2410C] mb-1">Founder</p>
                  <h3 className="text-2xl font-bold text-[#111315]">{COMPANY.founder}</h3>
                  <p className="text-sm text-[#4B5563] mt-0.5">{COMPANY.founderRole}</p>
                  <p className="text-xs text-[#6B7280] mt-3 inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#C2410C]" aria-hidden="true" />
                    <span>{COMPANY.location}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Contact & Enquiry */}
      <section id="contact" className="bg-white scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-xl mb-10 sm:mb-12">
            <p className="text-sm font-semibold text-[#C2410C] mb-2">Get in Touch</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#111315]">
              Contact &amp; Enquiry
            </h2>
            <p className="mt-3 text-base text-[#4B5563] leading-relaxed">
              Send your enquiry through Instagram (preferred) or WhatsApp using the form
              below, or reach us directly.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Direct Contact Links — Instagram 1st, WhatsApp 2nd, Call, Email (displayed) */}
            <div className="lg:col-span-5 space-y-3.5">
              <a
                href={getInstagramDmUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-4 p-4 sm:p-5 bg-[#111315] text-white rounded-sm hover:bg-[#1F2329] transition-colors"
              >
                <span className="flex items-center gap-3.5">
                  <Instagram className="w-5 h-5 text-[#FB923C] shrink-0" aria-hidden="true" />
                  <span>
                    <span className="block text-xs text-[#D1D5DB]">
                      Message on Instagram · Preferred
                    </span>
                    <span className="text-sm sm:text-base font-medium">
                      {COMPANY.instagramHandle}
                    </span>
                  </span>
                </span>
                <ArrowUpRight className="w-4 h-4 text-[#9CA3AF] shrink-0" aria-hidden="true" />
              </a>

              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-4 p-4 sm:p-5 bg-[#15803D] text-white rounded-sm hover:bg-[#166534] transition-colors"
              >
                <span className="flex items-center gap-3.5">
                  <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>
                    <span className="block text-xs text-white/85">WhatsApp Us</span>
                    <span className="font-mono text-base font-medium tabular-nums">
                      {COMPANY.phoneDisplay}
                    </span>
                  </span>
                </span>
                <ArrowUpRight className="w-4 h-4 text-white/80 shrink-0" aria-hidden="true" />
              </a>

              <a
                href={COMPANY.phoneHref}
                className="flex items-center justify-between gap-4 p-4 sm:p-5 bg-white border border-[#D1D5DB] text-[#111315] rounded-sm hover:border-[#111315] transition-colors"
              >
                <span className="flex items-center gap-3.5">
                  <Phone className="w-5 h-5 text-[#C2410C] shrink-0" aria-hidden="true" />
                  <span>
                    <span className="block text-xs text-[#6B7280]">Call Now</span>
                    <span className="font-mono text-base font-medium tabular-nums">
                      {COMPANY.phoneDisplay}
                    </span>
                  </span>
                </span>
                <ArrowUpRight className="w-4 h-4 text-[#6B7280] shrink-0" aria-hidden="true" />
              </a>

              <a
                href={getMailtoUrl()}
                className="flex items-center justify-between gap-4 p-4 sm:p-5 bg-white border border-[#D1D5DB] text-[#111315] rounded-sm hover:border-[#111315] transition-colors"
              >
                <span className="flex items-center gap-3.5 min-w-0">
                  <Mail className="w-5 h-5 text-[#C2410C] shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-xs text-[#6B7280]">Email</span>
                    <span className="block text-sm sm:text-base font-medium truncate">
                      {COMPANY.email}
                    </span>
                  </span>
                </span>
                <ArrowUpRight className="w-4 h-4 text-[#6B7280] shrink-0" aria-hidden="true" />
              </a>

              <p className="pt-2 text-sm text-[#4B5563] inline-flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#C2410C] shrink-0" aria-hidden="true" />
                <span>{COMPANY.location}</span>
              </p>
            </div>

            {/* Simple 5-field Enquiry Form */}
            <div className="lg:col-span-7">
              <EnquiryForm />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
