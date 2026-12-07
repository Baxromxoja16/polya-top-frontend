import type {
  ActorRole,
  BookingOrigin,
  BookingStatus,
  LineupStatus,
  ReviewStatus,
  Role,
  StandingStatus,
  VenueStatus,
} from '../api/types';

/**
 * Holat va rol yorliqlari (uz). `tone` — ma'no rangi (status-chip); rang hech qachon yolg'iz
 * ishlamaydi: yorliq matni doim ko'rinadi.
 */
export type Tone = 'neutral' | 'info' | 'good' | 'warn' | 'bad';
export interface Label {
  text: string;
  tone: Tone;
}

export const BOOKING_STATUS: Record<BookingStatus, Label> = {
  PENDING: { text: 'Kutilmoqda', tone: 'warn' },
  CONFIRMED: { text: 'Tasdiqlangan', tone: 'good' },
  REJECTED: { text: 'Rad etilgan', tone: 'bad' },
  EXPIRED: { text: 'Javobsiz qoldi', tone: 'bad' },
  CANCELLED_BY_PLAYER: { text: "O'yinchi bekor qildi", tone: 'neutral' },
  CANCELLED_BY_OWNER: { text: 'Owner bekor qildi', tone: 'bad' },
  COMPLETED: { text: "O'ynaldi", tone: 'info' },
  NO_SHOW: { text: 'Kelmadi', tone: 'bad' },
};

export const BOOKING_ORIGIN: Record<BookingOrigin, Label> = {
  REQUEST: { text: "So'rov", tone: 'info' },
  MANUAL: { text: "Qo'lda", tone: 'neutral' },
  STANDING: { text: 'Doimiy bron', tone: 'neutral' },
};

export const VENUE_STATUS: Record<VenueStatus, Label> = {
  PENDING_REVIEW: { text: "Ko'rib chiqilmoqda", tone: 'warn' },
  APPROVED: { text: 'Faol', tone: 'good' },
  REJECTED: { text: 'Rad etilgan', tone: 'bad' },
  ARCHIVED: { text: 'Arxivda', tone: 'neutral' },
  BLOCKED: { text: 'Bloklangan', tone: 'bad' },
};

export const ROLE: Record<Role, Label> = {
  PLAYER: { text: "O'yinchi", tone: 'neutral' },
  OWNER: { text: 'Owner', tone: 'info' },
  STAFF: { text: 'Xodim', tone: 'neutral' },
  MODERATOR: { text: 'Moderator', tone: 'neutral' },
  ADMIN: { text: 'Admin', tone: 'warn' },
};

export const USER_STATUS: Record<'ACTIVE' | 'BLOCKED', Label> = {
  ACTIVE: { text: 'Faol', tone: 'good' },
  BLOCKED: { text: 'Bloklangan', tone: 'bad' },
};

export const STANDING_STATUS: Record<StandingStatus, Label> = {
  PENDING: { text: 'Kutilmoqda', tone: 'warn' },
  ACTIVE: { text: 'Faol', tone: 'good' },
  REJECTED: { text: 'Rad etilgan', tone: 'bad' },
  EXPIRED: { text: 'Javobsiz qoldi', tone: 'bad' },
  ENDED: { text: 'Tugagan', tone: 'neutral' },
  CANCELLED_BY_PLAYER: { text: "O'yinchi bekor qildi", tone: 'neutral' },
  CANCELLED_BY_OWNER: { text: 'Owner bekor qildi', tone: 'bad' },
  TERMINATED: { text: "To'xtatilgan", tone: 'bad' },
};

export const LINEUP_STATUS: Record<LineupStatus, Label> = {
  OPEN: { text: 'Ochiq', tone: 'info' },
  FULL: { text: "To'ldi", tone: 'good' },
  CLOSED: { text: 'Yopilgan', tone: 'neutral' },
  EXPIRED: { text: "Muddati o'tdi", tone: 'neutral' },
  CANCELLED: { text: 'Bekor', tone: 'bad' },
};

export const REVIEW_STATUS: Record<ReviewStatus, Label> = {
  VISIBLE: { text: "Ko'rinadi", tone: 'good' },
  HIDDEN: { text: 'Yashirilgan', tone: 'warn' },
  DELETED: { text: "O'chirilgan", tone: 'neutral' },
};

export const ACTOR_ROLE: Record<ActorRole, Label> = {
  PLAYER: { text: "O'yinchi", tone: 'neutral' },
  OWNER: { text: 'Owner', tone: 'info' },
  STAFF: { text: 'Xodim', tone: 'info' },
  ADMIN: { text: 'Admin', tone: 'warn' },
  SYSTEM: { text: 'Tizim', tone: 'neutral' },
};

export const PLAN: Record<string, Label> = {
  FREE: { text: 'FREE', tone: 'neutral' },
  PREMIUM: { text: 'PREMIUM', tone: 'info' },
};

const SUBSCRIPTION_SOURCE: Record<string, string> = {
  FOUNDER_TRIAL: 'Asoschi hamkor (sinov)',
  MANUAL_PAYMENT: 'Qo‘lda to‘lov',
};
export const subscriptionSource = (s: string): string => SUBSCRIPTION_SOURCE[s] ?? s;

/** ISO hafta kuni 1 = dushanba */
export const WEEKDAYS_SHORT = ['Du', 'Se', 'Cho', 'Pa', 'Ju', 'Sha', 'Ya'] as const;
export const WEEKDAYS = [
  'Dushanba',
  'Seshanba',
  'Chorshanba',
  'Payshanba',
  'Juma',
  'Shanba',
  'Yakshanba',
] as const;

export type LabelKind =
  | 'booking'
  | 'origin'
  | 'venue'
  | 'role'
  | 'user'
  | 'standing'
  | 'lineup'
  | 'review'
  | 'actor'
  | 'plan';

const TABLES: Record<LabelKind, Record<string, Label>> = {
  booking: BOOKING_STATUS,
  origin: BOOKING_ORIGIN,
  venue: VENUE_STATUS,
  role: ROLE,
  user: USER_STATUS,
  standing: STANDING_STATUS,
  lineup: LINEUP_STATUS,
  review: REVIEW_STATUS,
  actor: ACTOR_ROLE,
  plan: PLAN,
};

export function label(kind: LabelKind, value: string): Label {
  return TABLES[kind][value] ?? { text: value, tone: 'neutral' };
}
