import { HttpClient, httpResource } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type {
  AdminActionResult,
  AdminAttention,
  AdminBookingDetail,
  AdminBookingsPage,
  AdminCampaigns,
  AdminCities,
  AdminHeatmap,
  AdminLineupsPage,
  AdminOverview,
  AdminOwnersPage,
  AdminReviewsPage,
  AdminStandingPage,
  AdminSubscriptionsPage,
  AdminTimeseries,
  AdminUserDetail,
  AdminUsersPage,
  AdminVenueDetail,
  AdminVenuesPage,
} from '@core/api/types';
import { APP_CONFIG } from '@core/config/app-config';
import { type QueryValue, cleanParams } from '@shared/utils/url-state';
import { firstValueFrom } from 'rxjs';

type Params = Record<string, QueryValue | readonly string[]>;
/** Reaktiv parametrlar: `undefined` qaytsa — so'rov yuborilmaydi (masalan, id hali yo'q) */
type ParamsFn = () => Params | undefined;

/**
 * Admin REST (`/admin/*`, frontend TZ 4) — o'qish `httpResource` (filtr signali o'zgarsa
 * avtomatik qayta yuklanadi, eski so'rov bekor qilinadi), amallar — Promise.
 * Resurs metodlari komponent maydonida chaqiriladi (injection context).
 */
@Injectable({ providedIn: 'root' })
export class AdminApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(APP_CONFIG).apiUrl}/admin`;

  private res<T>(path: string | (() => string | undefined), params: ParamsFn = () => ({})) {
    return httpResource<T>(() => {
      const p = typeof path === 'string' ? path : path();
      const q = params();
      if (p === undefined || q === undefined) return undefined;
      return { url: `${this.base}${p}`, params: cleanParams(q) };
    });
  }

  // ------------------------------------------------------------------ o'qish
  overview = (q: ParamsFn) => this.res<AdminOverview>('/overview', q);
  timeseries = (q: ParamsFn) => this.res<AdminTimeseries>('/timeseries', q);
  heatmap = (q: ParamsFn) => this.res<AdminHeatmap>('/heatmap', q);
  attention = () => this.res<AdminAttention>('/attention');
  venues = (q: ParamsFn) => this.res<AdminVenuesPage>('/venues', q);
  venue = (id: () => string | undefined, q: ParamsFn) =>
    this.res<AdminVenueDetail>(() => (id() ? `/venues/${id()}` : undefined), q);
  owners = (q: ParamsFn) => this.res<AdminOwnersPage>('/owners', q);
  bookings = (q: ParamsFn) => this.res<AdminBookingsPage>('/bookings', q);
  booking = (id: () => string | undefined) =>
    this.res<AdminBookingDetail>(() => (id() ? `/bookings/${id()}` : undefined));
  users = (q: ParamsFn) => this.res<AdminUsersPage>('/users', q);
  user = (id: () => string | undefined) =>
    this.res<AdminUserDetail>(() => (id() ? `/users/${id()}` : undefined));
  standing = (q: ParamsFn) => this.res<AdminStandingPage>('/standing', q);
  lineups = (q: ParamsFn) => this.res<AdminLineupsPage>('/lineups', q);
  reviews = (q: ParamsFn) => this.res<AdminReviewsPage>('/reviews', q);
  campaigns = () => this.res<AdminCampaigns>('/campaigns');
  subscriptions = (q: ParamsFn) => this.res<AdminSubscriptionsPage>('/subscriptions', q);
  cities = () => this.res<AdminCities>('/cities');

  // ------------------------------------------------------------------ amallar
  approveVenue = (id: string) => this.post(`/venues/${id}/approve`);
  rejectVenue = (id: string, reason?: string) => this.post(`/venues/${id}/reject`, { reason });
  blockVenue = (id: string, reason: string) => this.post(`/venues/${id}/block`, { reason });
  unblockVenue = (id: string) => this.post(`/venues/${id}/unblock`);
  extendPremium = (id: string, days: number) => this.post(`/venues/${id}/premium`, { days });
  blockUser = (id: string, reason: string) => this.post(`/users/${id}/block`, { reason });
  unblockUser = (id: string) => this.post(`/users/${id}/unblock`);
  moderateReview = (id: string, visible: boolean) =>
    this.post(`/reviews/${id}/moderate`, { visible });

  private post(path: string, body: object = {}): Promise<AdminActionResult> {
    return firstValueFrom(this.http.post<AdminActionResult>(`${this.base}${path}`, body));
  }
}
