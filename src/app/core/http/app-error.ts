import { HttpErrorResponse } from '@angular/common/http';
import type { ProblemDetails } from '../api/types';
import { errorMessage } from '../i18n/error-messages';

/** Ilova ichidagi yagona xato ko'rinishi (RFC 9457 Problem Details'dan) */
export interface AppError {
  status: number;
  /** Backend `code` (bot bilan bir xil) yoki `NETWORK`, `UNKNOWN` */
  code: string;
  /** Foydalanuvchiga ko'rsatiladigan matn */
  message: string;
  /** Backend log'ini topish uchun (`x-request-id`) */
  requestId: string | null;
  fields: { path: string; message: string }[];
}

function isProblem(body: unknown): body is ProblemDetails {
  return typeof body === 'object' && body !== null && 'code' in body && 'status' in body;
}

export function toAppError(error: unknown): AppError {
  if (error instanceof HttpErrorResponse) {
    const requestId = error.headers?.get('x-request-id') ?? null;
    if (error.status === 0) {
      return {
        status: 0,
        code: 'NETWORK',
        message: errorMessage('NETWORK'),
        requestId,
        fields: [],
      };
    }
    if (isProblem(error.error)) {
      const p = error.error;
      return {
        status: p.status,
        code: p.code,
        message: errorMessage(p.code, p.detail ?? p.title),
        requestId: p.requestId ?? requestId,
        fields: (p.errors ?? []).map(({ path, message }) => ({ path, message })),
      };
    }
    return {
      status: error.status,
      code: 'UNKNOWN',
      message: errorMessage('UNKNOWN'),
      requestId,
      fields: [],
    };
  }
  return {
    status: 0,
    code: 'UNKNOWN',
    message: errorMessage('UNKNOWN'),
    requestId: null,
    fields: [],
  };
}
