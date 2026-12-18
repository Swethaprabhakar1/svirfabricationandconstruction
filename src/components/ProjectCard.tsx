import { useEffect, useState } from 'react';
import { ArrowUpRight, Instagram } from 'lucide-react';
import type { ProjectItem } from '../data/projects';
import type { ProjectPhotoOverride } from '../lib/projectOverrides';
import { BrandMark } from './BrandMark';

interface ProjectCardProps {
  project: ProjectItem;
  override?: ProjectPhotoOverride;
}

export function ProjectPlaceholder({ project }: { project: ProjectItem }) {
  return (
    <div className="relative w-full h-full bg-[#111315] architectural-grid-dark overflow-hidden flex flex-col items-center justify-center p-6 text-center">
      {project.locationBackdrop && (
        <>
          <img
            src={project.locationBackdrop}
            alt={project.locationBackdropLabel || `${project.location} background`}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-25"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[#111315]/70"
          />
        </>
      )}

      <div className="relative z-10 flex flex-col items-center">
        <BrandMark size="md" surface="dark" decorative className="mb-3.5" />
        <span className="font-display font-bold text-base text-white leading-snug max-w-[22ch]">
          {project.title}
        </span>
        <span className="text-xs text-[#D1D5DB] mt-1">{project.location}</span>
      </div>

      {project.locationBackdropLabel && (
        <span className="relative z-10 mt-auto pt-3 text-[11px] text-[#9CA3AF]">
          {project.locationBackdropLabel}
        </span>
      )}
    </div>
  );
}

export function ProjectCard({ project, override }: ProjectCardProps) {
  const activeSrc = override?.usePlaceholder
    ? null
    : override?.imageUrl?.trim() || project.defaultImage;

  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [activeSrc]);

  const showImage = Boolean(activeSrc) && !imgFailed;

  return (
    <article className="group flex flex-col bg-white border border-[#E5E7EB] transition-colors duration-150 hover:border-[#111315]">
      <a
        href={project.instagramUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block aspect-[4/3] w-full overflow-hidden bg-[#111315]"
        aria-label={`Open Project ${project.number} – ${project.title} on Instagram`}
      >
        {showImage && activeSrc ? (
          <img
            src={activeSrc}
            alt={`Project ${project.number}: ${project.title} in ${project.location}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <ProjectPlaceholder project={project} />
        )}
      </a>

      <div className="flex flex-col flex-1 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs mb-2">
          <span className="font-mono font-medium text-[#C2410C] tabular-nums">
            Project {project.number}
          </span>
          <span aria-hidden="true" className="text-[#9CA3AF]">
            ·
          </span>
          <span className="text-[#4B5563]">{project.location}</span>
        </div>

        <h3 className="text-lg font-bold text-[#111315] leading-snug mb-2">
          {project.title}
        </h3>

        <p className="text-sm text-[#4B5563] leading-relaxed mb-6 flex-1">
          {project.description}
        </p>

        <a
          href={project.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold border border-[#111315] text-[#111315] rounded-sm hover:bg-[#111315] hover:text-white transition-colors duration-150 whitespace-nowrap"
        >
          <Instagram className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>View on Instagram</span>
          <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
