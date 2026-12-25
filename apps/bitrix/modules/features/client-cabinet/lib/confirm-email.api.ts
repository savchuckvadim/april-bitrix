import { pbxRequest } from '@workspace/bitrix';

const CONFIRM_EMAIL_PATH = '/api/cabinet/auth/confirm-email';

/** Ссылка подтверждения почты: годится ли и чья она. */
export interface ConfirmEmailLink {
    valid: boolean;
    /** «i***@domain.ru»; null — ссылка не годится. */
    emailMasked: string | null;
}

/**
 * Проверить ссылку. Ничего не подтверждает: почтовые проверщики открывают
 * ссылки сами, поэтому подтверждает только кнопка.
 */
export const inspectConfirmEmailLink = (
    token: string,
): Promise<ConfirmEmailLink> =>
    pbxRequest<ConfirmEmailLink>({
        method: 'GET',
        path: `${CONFIRM_EMAIL_PATH}/${encodeURIComponent(token)}`,
        anonymous: true,
    });

/**
 * Подтвердить почту. Отказ сервера (ссылка погасла, слишком частые попытки)
 * приходит как PbxApiError с русским текстом.
 */
export const confirmEmail = async (token: string): Promise<true> => {
    await pbxRequest<{ ok: boolean }>({
        method: 'POST',
        path: CONFIRM_EMAIL_PATH,
        body: { token },
        anonymous: true,
    });
    return true;
};
