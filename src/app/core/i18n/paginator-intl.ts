import { Injectable } from '@angular/core';
import { MatPaginatorIntl } from '@angular/material/paginator';

/** Material paginator matnlari (uz) */
@Injectable()
export class UzPaginatorIntl extends MatPaginatorIntl {
  override itemsPerPageLabel = 'Sahifada:';
  override nextPageLabel = 'Keyingi sahifa';
  override previousPageLabel = 'Oldingi sahifa';
  override firstPageLabel = 'Birinchi sahifa';
  override lastPageLabel = 'Oxirgi sahifa';
  override getRangeLabel = (page: number, pageSize: number, length: number): string => {
    if (length === 0) return '0 ta';
    const start = page * pageSize;
    const end = Math.min(start + pageSize, length);
    return `${start + 1}–${end} / ${length}`;
  };
}
