import type { AppConfig } from '../app/core/config/app-config';

/** `ng serve`: /api → http://localhost:3000 (proxy.conf.json) */
export const environment: AppConfig = {
  apiUrl: '/api/v1',
  botUrl: null,
  timeZone: 'Asia/Tashkent',
};
