export interface OfficialLink {
  id: string;
  name: string;
  category: string;
  url: string;
  description: string;
}

/**
 * Curated direct links to verified official public portals.
 * Jal-Rakshya does not generate or impersonate government advisories.
 */
export const OFFICIAL_LINKS: OfficialLink[] = [
  {
    id: 'cgwb',
    name: 'Central Ground Water Board (CGWB)',
    category: 'Groundwater Data',
    url: 'https://cgwb.gov.in/',
    description:
      'National groundwater reports, aquifer maps, and yearbooks published by the Ministry of Jal Shakti.',
  },
  {
    id: 'india-wris',
    name: 'India-WRIS (Water Resources Information System)',
    category: 'Monitoring Portal',
    url: 'https://indiawris.gov.in/',
    description:
      'Public portal for historical groundwater level, rainfall, and surface water time-series datasets.',
  },
  {
    id: 'gsda-mh',
    name: 'GSDA Maharashtra',
    category: 'State Agency',
    url: 'https://gsda.maharashtra.gov.in/',
    description:
      'Groundwater Surveys and Development Agency, Government of Maharashtra — district assessments and schemes.',
  },
  {
    id: 'imd',
    name: 'India Meteorological Department (IMD)',
    category: 'Rainfall & Weather',
    url: 'https://mausam.imd.gov.in/',
    description: 'Official rainfall records, monsoon forecasts, and drought bulletins.',
  },
  {
    id: 'jal-shakti',
    name: 'Department of Water Resources (Ministry of Jal Shakti)',
    category: 'National Programmes',
    url: 'https://jalshakti-dowr.gov.in/',
    description:
      'Official information on Jal Shakti Abhiyan, artificial recharge, and rainwater harvesting guidance.',
  },
  {
    id: 'nashik-gov',
    name: 'Nashik District Official Portal',
    category: 'District Administration',
    url: 'https://nashik.gov.in/',
    description: 'Official website of the Nashik District Collectorate and local notices.',
  },
];
