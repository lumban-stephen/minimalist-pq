export type Theme = 'paper' | 'dark' | 'court' | 'clay' | 'slate' | 'dark-court' | 'dark-clay' | 'dark-slate';

export interface ThemeMeta {
  id: Theme;
  label: string;
  swatchBg: string;
  swatchInk: string;
  swatchSeal: string;
  metaColor: string;
  colorScheme: 'light' | 'dark';
}

export const THEME_LIST: ThemeMeta[] = [
  {
    id: 'paper',
    label: 'Club Paper',
    swatchBg: '#F5F4F6',
    swatchInk: '#16181A',
    swatchSeal: '#DCDDF3',
    metaColor: '#F5F4F6',
    colorScheme: 'light',
  },
  {
    id: 'court',
    label: 'Sage Court',
    swatchBg: '#F1F5F2',
    swatchInk: '#14261E',
    swatchSeal: '#B8DEC6',
    metaColor: '#F1F5F2',
    colorScheme: 'light',
  },
  {
    id: 'clay',
    label: 'Terracotta Clay',
    swatchBg: '#F7F1EB',
    swatchInk: '#261A16',
    swatchSeal: '#E8C2B0',
    metaColor: '#F7F1EB',
    colorScheme: 'light',
  },
  {
    id: 'slate',
    label: 'Harbor Blue',
    swatchBg: '#EFF3F7',
    swatchInk: '#132234',
    swatchSeal: '#BDD6EC',
    metaColor: '#EFF3F7',
    colorScheme: 'light',
  },
  {
    id: 'dark',
    label: 'Night Charcoal',
    swatchBg: '#141517',
    swatchInk: '#ECEAE6',
    swatchSeal: '#3A4388',
    metaColor: '#141517',
    colorScheme: 'dark',
  },
  {
    id: 'dark-court',
    label: 'Midnight Court',
    swatchBg: '#101B17',
    swatchInk: '#E5F0E8',
    swatchSeal: '#4C9B70',
    metaColor: '#101B17',
    colorScheme: 'dark',
  },
  {
    id: 'dark-clay',
    label: 'Ember Clay',
    swatchBg: '#211713',
    swatchInk: '#F3E6DD',
    swatchSeal: '#C8754F',
    metaColor: '#211713',
    colorScheme: 'dark',
  },
  {
    id: 'dark-slate',
    label: 'Midnight Harbor',
    swatchBg: '#111B29',
    swatchInk: '#E4EDF7',
    swatchSeal: '#5687B8',
    metaColor: '#111B29',
    colorScheme: 'dark',
  },
];

const VALID_THEMES = new Set<Theme>(THEME_LIST.map((t) => t.id));
const STORAGE_KEY = 'minimalist-pq-theme';

export function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'paper';
  const stored = window.localStorage.getItem(STORAGE_KEY) as Theme | null;
  if (stored === ('light' as unknown as Theme)) return 'paper';
  if (stored && VALID_THEMES.has(stored)) return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'paper';
}

export function applyTheme(theme: Theme): void {
  const metaObj = THEME_LIST.find((t) => t.id === theme) ?? THEME_LIST[0];
  document.documentElement.dataset.theme = theme;
  window.localStorage.setItem(STORAGE_KEY, theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', metaObj.metaColor);
  }
}
