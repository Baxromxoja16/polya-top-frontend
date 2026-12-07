import type { AppConfig } from '../app/core/config/app-config';

/**
 * Produksiya. `apiUrl` — nisbiy bo'lsa, frontend API bilan bitta domen ortida (reverse proxy);
 * boshqa domen bo'lsa to'liq manzil va backend'da `WEB_ORIGINS`.
 */
export const environment: AppConfig = {
  apiUrl: '/api/v1',
  botUrl: 'https://t.me/polya_top_bot',
  timeZone: 'Asia/Tashkent',
};
