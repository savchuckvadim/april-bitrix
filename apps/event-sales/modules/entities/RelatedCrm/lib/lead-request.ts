/**
 * «Заявка» vs «лид».
 *
 * Заявка — лид с заполненным «Кодом партнёра» (UF_CRM_REG_NUMBER): это
 * чужое поле сайт-лидогена, одинаковое на всех порталах, по нему же идёт
 * распределение между отделами. Остальные лиды (холодные, звонки, мусор) —
 * просто лиды (решение владельца 10.12.2026).
 */
export const LEAD_REG_NUMBER_FIELD = 'UF_CRM_REG_NUMBER';

export const hasPartnerCode = (regNumber: string | null | undefined): boolean =>
    Boolean(regNumber?.trim());
