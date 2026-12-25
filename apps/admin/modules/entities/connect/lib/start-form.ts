import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { CONNECT_ERROR_TEXT } from '../consts/connect-errors.const';
import { START_ERROR, START_RESULT } from '../consts/connect.const';
import type {
    StartClientMode,
    StartConnectionPayload,
    StartConnectionResult,
    StartField,
    StartForm,
    StartFormErrors,
} from '../model';

/** Организация из адреса `?clientId=`; пусто или не число — `null`. */
export const parseClientIdParam = (value: string | null): number | null => {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
};

/** Пустая форма; пришли с организацией — она уже выбрана. */
export const initialStartForm = (clientId: number | null): StartForm => ({
    mode: clientId === null ? 'new' : 'existing',
    clientId,
    name: '',
    email: '',
    domain: '',
});

/** Чего не хватает до отправки; остальное проверяет сервер. */
export const validateStartForm = (form: StartForm): StartFormErrors => {
    const errors: StartFormErrors = {};
    if (form.mode === 'existing') {
        if (form.clientId === null) errors.client = START_ERROR.client;
    } else {
        const email = form.email.trim();
        if (!form.name.trim()) errors.name = START_ERROR.name;
        if (email && !email.includes('@')) errors.email = START_ERROR.email;
    }
    if (!form.domain.trim()) errors.domain = START_ERROR.domain;
    return errors;
};

/** Тело запроса: данные только выбранного варианта организации. */
export const startPayload = (form: StartForm): StartConnectionPayload => {
    const domain = form.domain.trim();
    if (form.mode === 'existing') {
        return form.clientId === null
            ? { domain }
            : { domain, clientId: form.clientId };
    }
    const email = form.email.trim();
    return {
        domain,
        clientName: form.name.trim(),
        ...(email ? { clientEmail: email } : {}),
    };
};

const statusOf = (error: unknown): number | null => {
    if (!error || typeof error !== 'object') return null;
    const { response } = error as { response?: { status?: unknown } };
    return typeof response?.status === 'number' ? response.status : null;
};

/** К какому полю относится отказ 400: сервер называет поле только словами. */
const fieldOfText = (text: string, mode: StartClientMode): StartField => {
    if (/e-?mail|почт/i.test(text)) return mode === 'new' ? 'email' : 'client';
    if (/домен|портал|адрес/i.test(text)) return 'domain';
    if (/организаци|клиент|назван/i.test(text)) {
        return mode === 'new' ? 'name' : 'client';
    }
    return 'domain';
};

export interface StartServerError {
    /** Поле, рядом с которым показать текст; `null` — общая ошибка формы. */
    field: StartField | null;
    text: string;
}

/**
 * Отказ сервера: 409 (портал чужой организации) — у домена, 400 — у поля,
 * о котором говорит текст, остальное — под формой.
 */
export const startServerError = (
    error: unknown,
    mode: StartClientMode,
): StartServerError => {
    const text = russianApiErrorText(error, CONNECT_ERROR_TEXT);
    const status = statusOf(error);
    if (status === 409) return { field: 'domain', text };
    if (status === 400) return { field: fieldOfText(text, mode), text };
    return { field: null, text };
};

export interface ClientOption {
    value: string;
    label: string;
    hint?: string;
    keywords?: string[];
}

/** Организации для выбора; одинаковые названия различает номер в поиске. */
export const clientOptions = (
    clients: readonly { id: number; name: string; email?: string | null }[],
): ClientOption[] =>
    clients.map(({ id, name, email }) => ({
        value: String(id),
        label: name,
        ...(email ? { hint: email } : {}),
        keywords: [String(id)],
    }));

/** Что получилось: портал и организация заведены или уже были. */
export const startResultText = (
    result: StartConnectionResult,
): { title: string; description: string } => ({
    title: result.createdPortal
        ? START_RESULT.created(result.domain)
        : START_RESULT.existed(result.domain),
    description: result.createdClient
        ? START_RESULT.clientCreated(result.clientName)
        : START_RESULT.clientTaken(result.clientName),
});
