import type { Cover } from '@/types';

/**
 * All 13 CUMID covers. Source files live in assets/cover (never modified) and
 * are copied to public/covers by `npm run prepare-covers`.
 *
 * `name` is the filename formatted into a readable title. Spelling follows the
 * printed artwork / official store names where the filename had a typo
 * ("temprorily" → Temporarily, "complecated" → Complicated, "Soft look" → Soft Looks).
 * `sourceFile` keeps the exact original filename.
 */
export const COVERS: Cover[] = [
  { id: 'lavender-bloom', name: 'Lavender Bloom', sourceFile: 'Lavender Bloom.webp', src: '/covers/lavender-bloom.webp', tone: '#B9A3DA', ink: '#2E2540' },
  { id: 'boo-whatever', name: 'Boo. Whatever.', sourceFile: 'Boo.whatever.webp', src: '/covers/boo-whatever.webp', tone: '#1C1A1F', ink: '#FAF6F1' },
  { id: 'kal-se-productive', name: 'Kal Se Productive', sourceFile: 'Kal se Productive.webp', src: '/covers/kal-se-productive.webp', tone: '#1F3FC4', ink: '#FAF6F1' },
  { id: 'soft-look-strong-opinions', name: 'Soft Looks, Strong Opinions', sourceFile: 'Soft look ,strong opinions.webp', src: '/covers/soft-look-strong-opinions.webp', tone: '#C6B2EA', ink: '#3A2530' },
  { id: 'low-battery', name: 'Low Battery', sourceFile: 'Low battery.webp', src: '/covers/low-battery.webp', tone: '#F2776C', ink: '#4A1418' },
  { id: 'complecated-thoughts', name: 'Complicated Thoughts', sourceFile: 'complecated Thoughts.webp', src: '/covers/complecated-thoughts.webp', tone: '#F7D44C', ink: '#3A2418' },
  { id: 'desi-by-default', name: 'Desi by Default', sourceFile: 'Desi by default.webp', src: '/covers/desi-by-default.webp', tone: '#F0B43A', ink: '#3A1F0A' },
  { id: 'too-many-tabs', name: 'Too Many Tabs', sourceFile: 'Too many tabs.webp', src: '/covers/too-many-tabs.webp', tone: '#F4F1EA', ink: '#141414' },
  { id: 'hero-in-progress', name: 'Hero in Progress', sourceFile: 'Hero in progress.webp', src: '/covers/hero-in-progress.webp', tone: '#2A2F6B', ink: '#FAF6F1' },
  { id: 'grounded-temprorily', name: 'Grounded Temporarily', sourceFile: 'Grounded temprorily.webp', src: '/covers/grounded-temprorily.webp', tone: '#9FCBEF', ink: '#1E2A44' },
  { id: 'plans-in-overdrive', name: 'Plans in Overdrive', sourceFile: 'plans in overdrive.webp', src: '/covers/plans-in-overdrive.webp', tone: '#1E4A2E', ink: '#F6E6A9' },
  { id: 'afterburner', name: 'Afterburner', sourceFile: 'afterburner.webp', src: '/covers/afterburner.webp', tone: '#1A2A4C', ink: '#FAF6F1' },
  { id: 'built-for-grit', name: 'Built for Grit', sourceFile: 'built for grit.webp', src: '/covers/built-for-grit.webp', tone: '#4A4630', ink: '#F2E3C2' },
];

export const DEFAULT_COVER_ID = 'lavender-bloom';

export const getCover = (id: string): Cover => COVERS.find((c) => c.id === id) ?? COVERS[0]!;

export const coverIndex = (id: string) => COVERS.findIndex((c) => c.id === id);
