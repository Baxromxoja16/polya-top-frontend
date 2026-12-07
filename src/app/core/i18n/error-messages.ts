/** Backend xato kodlari → foydalanuvchi matni (uz). Kod notanish bo'lsa — backend matni */
const MESSAGES: Record<string, string> = {
  NETWORK: "Serverga ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.",
  UNKNOWN: "Kutilmagan xato. Qayta urinib ko'ring.",
  VALIDATION_FAILED: "Ma'lumot noto'g'ri kiritildi.",
  UNAUTHORIZED: 'Sessiya tugagan. Qaytadan kiring.',
  TOKEN_EXPIRED: 'Sessiya tugagan. Qaytadan kiring.',
  TOKEN_INVALID: 'Sessiya yaroqsiz. Qaytadan kiring.',
  REFRESH_INVALID: 'Sessiya tugagan. Qaytadan kiring.',
  LOGIN_CODE_INVALID:
    "Kod noto'g'ri, eskirgan yoki allaqachon ishlatilgan. Botdan yangi kod oling.",
  FORBIDDEN: "Bu bo'limga ruxsatingiz yo'q.",
  ACCOUNT_BLOCKED: 'Akkauntingiz bloklangan.',
  RATE_LIMITED: "So'rovlar juda ko'p. Birozdan keyin urinib ko'ring.",
  VENUE_NOT_FOUND: 'Stadion topilmadi.',
  BOOKING_NOT_FOUND: 'Bandlov topilmadi.',
  USER_NOT_FOUND: 'Foydalanuvchi topilmadi.',
  REVIEW_NOT_FOUND: 'Sharh topilmadi.',
  ALREADY_HANDLED: "Bu amal allaqachon bajarilgan (yoki holat o'zgargan). Sahifani yangilang.",
  IS_ADMIN: "Adminni bloklab bo'lmaydi.",
  NO_CHANGE: "Holat o'zgarmadi — allaqachon shunday.",
};

export function errorMessage(code: string, fallback?: string): string {
  return MESSAGES[code] ?? fallback ?? MESSAGES['UNKNOWN']!;
}
