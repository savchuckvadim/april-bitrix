import type { BXUser } from '@workspace/bx';

/** Руководитель, который ставит задачи отделу, — свой на каждом портале. */
const HEAD_ID_BY_DOMAIN: Record<string, number> = {
    'alfacentr.bitrix24.ru': 158,
    'april-garant.bitrix24.ru': 107,
    'gsirk.bitrix24.ru': 5,
};

const DEFAULT_HEAD_ID = 1;

/** В отчёт уходит только ID: остальные данные руководителя бэк берёт сам. */
export const getDepartmentHead = (domain: string): BXUser =>
    ({ ID: HEAD_ID_BY_DOMAIN[domain] ?? DEFAULT_HEAD_ID }) as BXUser;
