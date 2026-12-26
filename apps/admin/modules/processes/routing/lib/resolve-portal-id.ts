/** Карточка портала и её страницы: `/portal/42`, `/portal/42/keys`. */
const PORTAL_CARD_PATH = /^\/portal\/(\d+)(?:\/|$)/;

/**
 * Id портала, если открыта его карточка. null — в остальной админке, в том
 * числе в списке порталов и в мастере `/connect/portal/42`.
 */
export const resolvePortalId = (pathname: string | null): string | null =>
    pathname?.match(PORTAL_CARD_PATH)?.[1] ?? null;
