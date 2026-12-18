import { VELLORE_LANDMARK_BG } from './company';

export interface ProjectItem {
  id: string;
  number: string;
  title: string;
  location: string;
  description: string;
  instagramUrl: string;
  /**
   * Default local photo saved from the matching official Instagram post.
   * Replace any file inside `/public/projects/` (keeping the same filename)
   * or update the photo live from the `/admin` Project Photos tab.
   */
  defaultImage: string;
  /**
   * Optional subtle location-themed background shown only when Project 09
   * is displayed in placeholder mode (clearly labeled as NOT the project photo).
   */
  locationBackdrop?: string;
  locationBackdropLabel?: string;
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'project-01',
    number: '01',
    title: 'Office Space Shed Work',
    location: 'Teynampet, Chennai',
    description: 'Shed work for office space.',
    instagramUrl: 'https://www.instagram.com/p/DTAEnLGD9AR/',
    defaultImage: '/projects/project-01.jpg',
  },
  {
    id: 'project-02',
    number: '02',
    title: 'Residential Project',
    location: 'Little Mount, Chennai',
    description: 'Residential fabrication work.',
    instagramUrl: 'https://www.instagram.com/p/DTAFQbOD43I/',
    defaultImage: '/projects/project-02.jpg',
  },
  {
    id: 'project-03',
    number: '03',
    title: 'RMZ Workspace',
    location: 'Perungudi, Chennai',
    description: 'Workspace-related fabrication project.',
    instagramUrl: 'https://www.instagram.com/p/DTAFxnPDwt7/',
    defaultImage: '/projects/project-03.jpg',
  },
  {
    id: 'project-04',
    number: '04',
    title: 'Residential Shed Work',
    location: 'T. Nagar, Chennai',
    description: 'Residential shed fabrication work.',
    instagramUrl: 'https://www.instagram.com/p/DUQlE4gjyWK/',
    defaultImage: '/projects/project-04.jpg',
  },
  {
    id: 'project-05',
    number: '05',
    title: 'Car Parking Shed',
    location: 'Adambakkam, Chennai',
    description: 'Car parking shed fabrication.',
    instagramUrl: 'https://www.instagram.com/p/DcyCxsKAUoR/',
    defaultImage: '/projects/project-05.jpg',
  },
  {
    id: 'project-06',
    number: '06',
    title: 'Royal Cafe',
    location: 'Urapakkam, Chennai',
    description: 'Fabrication and structural work for Royal Cafe.',
    instagramUrl: 'https://www.instagram.com/p/DeUA3eZj04w/',
    defaultImage: '/projects/project-06.jpg',
  },
  {
    id: 'project-07',
    number: '07',
    title: 'Site Fabrication Work',
    location: 'Thirumudivakkam, Chennai',
    description: 'On-site fabrication and roofing-related work.',
    instagramUrl: 'https://www.instagram.com/p/De3e0Z9D7T7/',
    defaultImage: '/projects/project-07.jpg',
  },
  {
    id: 'project-08',
    number: '08',
    title: 'Commercial Shed & Platform',
    location: 'Padur, OMR, Chennai',
    description:
      'Commercial fabrication work, including corridor platform and cafe shed structures.',
    instagramUrl: 'https://www.instagram.com/p/DgNEk1wjy-j/',
    defaultImage: '/projects/project-08.jpg',
  },
  {
    id: 'project-09',
    number: '09',
    title: 'Circular Glass Arch',
    location: 'Gudiyatham, Vellore',
    description:
      'Unique architectural fabrication featuring a circular glass arch and skylight structure.',
    instagramUrl: 'https://www.instagram.com/p/DgsOpX6jXFb/',
    defaultImage: '/projects/project-09.jpg',
    locationBackdrop: VELLORE_LANDMARK_BG,
    locationBackdropLabel: 'Vellore landmark background (not the actual project photo)',
  },
];
