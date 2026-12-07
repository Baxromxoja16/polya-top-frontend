import { InjectionToken } from '@angular/core';

export interface AppConfig {
  /** REST API ildizi, masalan `/api/v1` yoki `https://api.polya.top/api/v1` */
  apiUrl: string;
  /** Botga havola (login sahifasidagi tugma). `null` — tugma ko'rsatilmaydi */
  botUrl: string | null;
  /** Sana/vaqt ko'rsatish zonasi (API vaqtlari UTC) */
  timeZone: string;
}

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');
