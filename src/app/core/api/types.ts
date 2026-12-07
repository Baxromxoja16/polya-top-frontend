/**
 * API tiplari — `schema.d.ts` backend OpenAPI'sidan generatsiya qilinadi (`npm run api:sync`),
 * qo'lda tahrirlanmaydi. Bu fayl faqat qisqa nomlar beradi.
 */
import type { components } from './schema';

type S = components['schemas'];

export type ProblemDetails = S['ProblemDetails'];
export type TokenPair = S['TokenPair'];
export type Me = S['Me'];
export type Role = Me['roles'][number];

export type AdminPerson = S['AdminPerson'];
export type RequestFunnel = S['RequestFunnel'];
export type Games = S['Games'];
export type AdminOverview = S['AdminOverview'];
export type AdminTimeseries = S['AdminTimeseries'];
export type AdminHeatmap = S['AdminHeatmap'];
export type AdminAttention = S['AdminAttention'];
export type AdminBookingRow = S['AdminBookingRow'];
export type AdminBookingsPage = S['AdminBookingsPage'];
export type AdminBookingDetail = S['AdminBookingDetail'];
export type AdminVenueRow = S['AdminVenueRow'];
export type AdminVenuesPage = S['AdminVenuesPage'];
export type AdminVenueDetail = S['AdminVenueDetail'];
export type AdminOwnerRow = S['AdminOwnerRow'];
export type AdminOwnersPage = S['AdminOwnersPage'];
export type AdminUserRow = S['AdminUserRow'];
export type AdminUsersPage = S['AdminUsersPage'];
export type AdminUserDetail = S['AdminUserDetail'];
export type AdminStandingPage = S['AdminStandingPage'];
export type AdminStandingRow = AdminStandingPage['items'][number];
export type AdminLineupsPage = S['AdminLineupsPage'];
export type AdminLineupRow = AdminLineupsPage['items'][number];
export type AdminReviewsPage = S['AdminReviewsPage'];
export type AdminReviewRow = AdminReviewsPage['items'][number];
export type AdminCampaigns = S['AdminCampaigns'];
export type AdminSubscriptionsPage = S['AdminSubscriptionsPage'];
export type AdminSubscriptionRow = AdminSubscriptionsPage['items'][number];
export type AdminCities = S['AdminCities'];
export type AdminCity = AdminCities[number];
export type AdminActionResult = S['AdminActionResult'];

export type BookingStatus = AdminBookingRow['status'];
export type BookingOrigin = AdminBookingRow['origin'];
export type VenueStatus = AdminVenueRow['status'];
export type StandingStatus = AdminStandingRow['status'];
export type LineupStatus = AdminLineupRow['status'];
export type ReviewStatus = AdminReviewRow['status'];
export type ActorRole = AdminBookingDetail['history'][number]['actorRole'];

/** Admin jadvallari sahifasi (offset) */
export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export const BOOKING_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'REJECTED',
  'EXPIRED',
  'CANCELLED_BY_PLAYER',
  'CANCELLED_BY_OWNER',
  'COMPLETED',
  'NO_SHOW',
] as const satisfies readonly BookingStatus[];
export const BOOKING_ORIGINS = [
  'REQUEST',
  'MANUAL',
  'STANDING',
] as const satisfies readonly BookingOrigin[];
export const VENUE_STATUSES = [
  'PENDING_REVIEW',
  'APPROVED',
  'REJECTED',
  'ARCHIVED',
  'BLOCKED',
] as const satisfies readonly VenueStatus[];
export const ROLES = [
  'PLAYER',
  'OWNER',
  'STAFF',
  'MODERATOR',
  'ADMIN',
] as const satisfies readonly Role[];
export const STANDING_STATUSES = [
  'PENDING',
  'ACTIVE',
  'REJECTED',
  'EXPIRED',
  'ENDED',
  'CANCELLED_BY_PLAYER',
  'CANCELLED_BY_OWNER',
  'TERMINATED',
] as const satisfies readonly StandingStatus[];
export const LINEUP_STATUSES = [
  'OPEN',
  'FULL',
  'CLOSED',
  'EXPIRED',
  'CANCELLED',
] as const satisfies readonly LineupStatus[];
export const REVIEW_STATUSES = [
  'VISIBLE',
  'HIDDEN',
  'DELETED',
] as const satisfies readonly ReviewStatus[];
