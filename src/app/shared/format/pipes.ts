import { Pipe, type PipeTransform, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/app-config';
import {
  type DateStyle,
  formatDate,
  formatLocalDate,
  formatMinutes,
  formatMoney,
  formatNumber,
  formatPercent,
  formatPhone,
  formatRelative,
} from './format';

@Pipe({ name: 'num' })
export class NumPipe implements PipeTransform {
  transform(value: number | null | undefined, decimals = 0): string {
    return formatNumber(value, decimals);
  }
}

@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return formatMoney(value);
  }
}

@Pipe({ name: 'pct' })
export class PercentPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return formatPercent(value);
  }
}

@Pipe({ name: 'minutes' })
export class MinutesPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return formatMinutes(value);
  }
}

@Pipe({ name: 'phone' })
export class PhonePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return formatPhone(value);
  }
}

/** UTC vaqt → zona bo'yicha. Zona berilmasa — ilova standarti (Asia/Tashkent) */
@Pipe({ name: 'dt' })
export class DateTimePipe implements PipeTransform {
  private readonly zone = inject(APP_CONFIG).timeZone;
  transform(
    value: string | null | undefined,
    style: DateStyle = 'datetime',
    timeZone?: string,
  ): string {
    return formatDate(value, timeZone ?? this.zone, style);
  }
}

@Pipe({ name: 'localDate' })
export class LocalDatePipe implements PipeTransform {
  transform(value: string | null | undefined, withYear = true): string {
    return formatLocalDate(value, withYear);
  }
}

/** Nisbiy vaqt. Pure: sahifa yangilanganda qayta hisoblanadi (soniyalik aniqlik kerak emas) */
@Pipe({ name: 'relative' })
export class RelativePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return formatRelative(value);
  }
}

export const FORMAT_PIPES = [
  NumPipe,
  MoneyPipe,
  PercentPipe,
  MinutesPipe,
  PhonePipe,
  DateTimePipe,
  LocalDatePipe,
  RelativePipe,
] as const;
