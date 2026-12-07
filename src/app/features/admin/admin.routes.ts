import type { Routes } from '@angular/router';

/**
 * Admin bo'limi (frontend TZ 3). Har bir sahifa alohida lazy chunk. `:id` route param'lari
 * komponent `input()`iga bog'lanadi (withComponentInputBinding).
 */
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    title: 'Umumiy ko‘rinish',
    loadComponent: () => import('./dashboard/dashboard-page').then((m) => m.DashboardPage),
  },
  {
    path: 'owners',
    title: 'Ownerlar',
    loadComponent: () => import('./owners/owners-page').then((m) => m.OwnersPage),
  },
  {
    path: 'venues',
    title: 'Stadionlar',
    loadComponent: () => import('./venues/venues-page').then((m) => m.VenuesPage),
  },
  {
    path: 'venues/:id',
    title: 'Stadion',
    loadComponent: () => import('./venues/venue-detail-page').then((m) => m.VenueDetailPage),
  },
  {
    path: 'bookings',
    title: 'Bandlovlar',
    loadComponent: () => import('./bookings/bookings-page').then((m) => m.BookingsPage),
  },
  {
    path: 'bookings/:id',
    title: 'Bandlov',
    loadComponent: () => import('./bookings/booking-detail-page').then((m) => m.BookingDetailPage),
  },
  {
    path: 'users',
    title: 'Foydalanuvchilar',
    loadComponent: () => import('./users/users-page').then((m) => m.UsersPage),
  },
  {
    path: 'users/:id',
    title: 'Foydalanuvchi',
    loadComponent: () => import('./users/user-detail-page').then((m) => m.UserDetailPage),
  },
  {
    path: 'standing',
    title: 'Doimiy bronlar',
    loadComponent: () => import('./activity/standing-page').then((m) => m.StandingPage),
  },
  {
    path: 'lineups',
    title: 'O‘yinchi qidiryapmiz',
    loadComponent: () => import('./activity/lineups-page').then((m) => m.LineupsPage),
  },
  {
    path: 'reviews',
    title: 'Sharhlar',
    loadComponent: () => import('./activity/reviews-page').then((m) => m.ReviewsPage),
  },
  {
    path: 'marketing',
    title: 'Marketing',
    loadComponent: () => import('./business/marketing-page').then((m) => m.MarketingPage),
  },
  {
    path: 'subscriptions',
    title: 'Obunalar',
    loadComponent: () => import('./business/subscriptions-page').then((m) => m.SubscriptionsPage),
  },
  {
    path: 'cities',
    title: 'Shaharlar',
    loadComponent: () => import('./business/cities-page').then((m) => m.CitiesPage),
  },
];
