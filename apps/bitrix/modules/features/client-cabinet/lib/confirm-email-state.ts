import { CONFIRM_EMAIL_TEXT } from './cabinet-texts';
import type { ConfirmEmailLink } from './confirm-email.api';

/** Что показывает страница подтверждения почты. */
export type ConfirmEmailState =
    | { kind: 'loading' }
    /** Сервер не ответил — о самой ссылке ничего не известно. */
    | { kind: 'failed' }
    | { kind: 'invalid' }
    | { kind: 'ready'; emailMasked: string | null }
    | { kind: 'confirmed' };

export interface ConfirmEmailInput {
    loading: boolean;
    /** null — ссылку ещё не проверили или проверить не удалось. */
    link: ConfirmEmailLink | null;
    confirmed: boolean;
}

/**
 * Состояние страницы. Подтверждено — главное: после подтверждения ссылка
 * гаснет, и её проверка ответила бы «не годна».
 */
export const confirmEmailState = ({
    loading,
    link,
    confirmed,
}: ConfirmEmailInput): ConfirmEmailState => {
    if (confirmed) return { kind: 'confirmed' };
    if (loading) return { kind: 'loading' };
    if (!link) return { kind: 'failed' };
    return link.valid
        ? { kind: 'ready', emailMasked: link.emailMasked }
        : { kind: 'invalid' };
};

const CYRILLIC = /[а-яё]/i;
/** «Ошибка запроса (500)» — код ответа человеку ничего не говорит. */
const STATUS_CODE = /\(\d{3}\)/;

/** Почему не подтвердилось: причина сервера, если её поймёт человек. */
export const confirmErrorText = (error: string | null): string | null => {
    if (error === null) return null;
    return CYRILLIC.test(error) && !STATUS_CODE.test(error)
        ? error
        : CONFIRM_EMAIL_TEXT.confirmFailed;
};
