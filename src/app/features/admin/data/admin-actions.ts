import { Injectable, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import type { AdminActionResult } from '@core/api/types';
import { toAppError } from '@core/http/app-error';
import { formatDate } from '@shared/format/format';
import {
  type ActionDialogData,
  type ActionDialogResult,
  askAction,
} from '@shared/ui/action-dialog';
import { APP_CONFIG } from '@core/config/app-config';
import { AdminApi } from './admin-api';

/**
 * Admin amallari: tasdiqlash dialogi → API → natija xabari. Har bir amal bot bilan bir xil
 * use case orqali bajariladi (xabarnomalar ham ketadi), shuning uchun dialogda oqibati yoziladi.
 */
@Injectable({ providedIn: 'root' })
export class AdminActions {
  private readonly api = inject(AdminApi);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  private readonly zone = inject(APP_CONFIG).timeZone;

  /** Amal bajarilmoqda (tugmalarni o'chirish uchun) */
  readonly busy = signal(false);

  approveVenue(id: string, name: string) {
    return this.run(
      {
        title: 'Stadionni tasdiqlash',
        message: `"${name}" faollashadi va qidiruvda ko'rinadi. Egasiga xabar boradi; ariza bo'lsa — OWNER roli beriladi.`,
        confirmText: 'Tasdiqlash',
      },
      () => this.api.approveVenue(id),
      (r) => (r.becameOwner ? 'Tasdiqlandi. Egasi endi Owner.' : 'Tasdiqlandi.'),
    );
  }

  rejectVenue(id: string, name: string) {
    return this.run(
      {
        title: 'Stadionni rad etish',
        message: `"${name}" rad etiladi, egasiga sabab bilan xabar boradi.`,
        confirmText: 'Rad etish',
        danger: true,
        reason: 'optional',
      },
      (v) => this.api.rejectVenue(id, v.reason),
      () => 'Rad etildi.',
    );
  }

  blockVenue(id: string, name: string) {
    return this.run(
      {
        title: 'Stadionni bloklash',
        message: `"${name}" qidiruvdan olinadi. Kelgusi barcha bandlovlar bekor qilinadi va o'yinchilarga sabab bilan xabar boradi.`,
        confirmText: 'Bloklash',
        danger: true,
        reason: 'required',
      },
      (v) => this.api.blockVenue(id, v.reason!),
      (r) => `Bloklandi. Bekor qilingan bandlovlar: ${r.cancelledBookings ?? 0}.`,
    );
  }

  unblockVenue(id: string, name: string) {
    return this.run(
      {
        title: 'Blokdan chiqarish',
        message: `"${name}" yana faol bo'ladi.`,
        confirmText: 'Blokdan chiqarish',
      },
      () => this.api.unblockVenue(id),
      () => 'Blokdan chiqarildi.',
    );
  }

  extendPremium(id: string, name: string) {
    return this.run(
      {
        title: 'PREMIUM’ni uzaytirish',
        message: `"${name}" uchun PREMIUM muddati (qo'lda to'lov). Joriy muddat tugamagan bo'lsa — uning ustiga qo'shiladi.`,
        confirmText: 'Uzaytirish',
        days: { initial: 30, min: 1, max: 366 },
      },
      (v) => this.api.extendPremium(id, v.days!),
      (r) => `PREMIUM ${formatDate(r.premiumUntil, this.zone, 'date')} gacha.`,
    );
  }

  blockUser(id: string, name: string) {
    return this.run(
      {
        title: 'Foydalanuvchini bloklash',
        message: `${name} botdan foydalana olmaydi. Uning faol so'rovlari va bandlovlari bekor qilinadi, e'lonlari yopiladi; tegishli Ownerlarga xabar boradi.`,
        confirmText: 'Bloklash',
        danger: true,
        reason: 'required',
      },
      (v) => this.api.blockUser(id, v.reason!),
      (r) => `Bloklandi. Bekor qilingan bandlovlar: ${r.cancelledBookings ?? 0}.`,
    );
  }

  unblockUser(id: string, name: string) {
    return this.run(
      {
        title: 'Blokdan chiqarish',
        message: `${name} yana botdan foydalana oladi.`,
        confirmText: 'Blokdan chiqarish',
      },
      () => this.api.unblockUser(id),
      () => 'Blokdan chiqarildi.',
    );
  }

  moderateReview(id: string, visible: boolean) {
    return this.run(
      {
        title: visible ? 'Sharhni ko‘rsatish' : 'Sharhni yashirish',
        message: visible
          ? 'Sharh stadion kartochkasida yana ko‘rinadi va reytingga kiradi.'
          : 'Sharh yashiriladi va reytingdan chiqariladi.',
        confirmText: visible ? 'Ko‘rsatish' : 'Yashirish',
        danger: !visible,
      },
      () => this.api.moderateReview(id, visible),
      () => (visible ? 'Sharh ko‘rsatildi.' : 'Sharh yashirildi.'),
    );
  }

  /** `true` — bajarildi (sahifa ma'lumotini qayta yuklash kerak) */
  private async run(
    dialog: ActionDialogData,
    call: (v: ActionDialogResult) => Promise<AdminActionResult>,
    done: (r: AdminActionResult) => string,
  ): Promise<boolean> {
    const values = await askAction(this.dialog, dialog);
    if (!values) return false;
    this.busy.set(true);
    try {
      const result = await call(values);
      this.snack.open(done(result), 'OK', { duration: 5000 });
      return true;
    } catch (e) {
      const err = toAppError(e);
      this.snack.open(err.message, 'Yopish', { duration: 8000, politeness: 'assertive' });
      // ALREADY_HANDLED — holat boshqa joyda o'zgargan: sahifani yangilash foydali
      return err.code === 'ALREADY_HANDLED';
    } finally {
      this.busy.set(false);
    }
  }
}
