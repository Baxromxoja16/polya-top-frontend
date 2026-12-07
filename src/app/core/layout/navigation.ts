import type { Role } from '../api/types';

export interface NavItem {
  label: string;
  /** Material Symbols nomi */
  icon: string;
  path: string;
  /** Faqat to'liq mos kelganda faol (bosh sahifa) */
  exact?: boolean;
}

export interface NavSection {
  title: string;
  /** Shu rollardan biri bo'lsa ko'rinadi */
  roles: readonly Role[];
  items: readonly NavItem[];
}

/**
 * Yon menyu — rol bo'yicha konfiguratsiya. Yangi rol paneli (Owner, o'yinchi web'i) qo'shilganda
 * shu yerga bo'lim, `app.routes.ts`ga lazy route qo'shiladi; Shell o'zgarmaydi.
 */
export const NAVIGATION: readonly NavSection[] = [
  {
    title: 'Monitoring',
    roles: ['ADMIN'],
    items: [
      { label: 'Umumiy ko‘rinish', icon: 'monitoring', path: '/admin', exact: true },
      { label: 'Ownerlar', icon: 'manage_accounts', path: '/admin/owners' },
      { label: 'Stadionlar', icon: 'stadium', path: '/admin/venues' },
      { label: 'Bandlovlar', icon: 'event_note', path: '/admin/bookings' },
      { label: 'Foydalanuvchilar', icon: 'group', path: '/admin/users' },
    ],
  },
  {
    title: 'Faoliyat',
    roles: ['ADMIN'],
    items: [
      { label: 'Doimiy bronlar', icon: 'event_repeat', path: '/admin/standing' },
      { label: 'O‘yinchi qidiryapmiz', icon: 'diversity_3', path: '/admin/lineups' },
      { label: 'Sharhlar', icon: 'reviews', path: '/admin/reviews' },
    ],
  },
  {
    title: 'Biznes',
    roles: ['ADMIN'],
    items: [
      { label: 'Marketing', icon: 'campaign', path: '/admin/marketing' },
      { label: 'Obunalar', icon: 'workspace_premium', path: '/admin/subscriptions' },
      { label: 'Shaharlar', icon: 'location_city', path: '/admin/cities' },
    ],
  },
  {
    title: 'Stadionim',
    roles: ['OWNER', 'STAFF'],
    items: [{ label: 'Owner paneli', icon: 'storefront', path: '/owner' }],
  },
];

export function navigationFor(roles: readonly Role[]): NavSection[] {
  return NAVIGATION.filter((s) => s.roles.some((r) => roles.includes(r)));
}
