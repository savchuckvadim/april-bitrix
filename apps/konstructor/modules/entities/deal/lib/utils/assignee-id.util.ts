import type { IBXCompany, IBXDeal } from '@bitrix/index';

/**
 * Ответственный, от лица которого идут документы: ответственный сделки, без
 * сделки — ответственный компании. 0 — не определён (документы подпишет
 * текущий пользователь).
 */
export const resolveAssigneeId = (
    deal: Pick<IBXDeal, 'ASSIGNED_BY_ID'> | null | undefined,
    company: Pick<IBXCompany, 'ASSIGNED_BY_ID'> | null | undefined,
): number => Number(deal?.ASSIGNED_BY_ID) || Number(company?.ASSIGNED_BY_ID) || 0;
