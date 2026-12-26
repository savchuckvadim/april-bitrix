import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { CONNECT_ERROR_TEXT } from '../consts/connect-errors.const';
import {
    NO_EMPLOYEE,
    type StartClientMode,
    type StartField,
    type StartForm,
} from '../model';

const statusOf = (error: unknown): number | null => {
    if (!error || typeof error !== 'object') return null;
    const { response } = error as { response?: { status?: unknown } };
    return typeof response?.status === 'number' ? response.status : null;
};

/** Так сервер начинает отказы о данных владельца: «owner.Укажите email». */
const OWNER_PREFIX = /^owner\./;

const EMAIL = /e-?mail|почт/i;

/** Слова, по которым видно, что отказ о владельце, а не об организации. */
const ABOUT_OWNER = /владел|уч[её]т(к|н)|сотрудник/i;

/** Просят другой email организации: своего нет, взяли почту владельца. */
const ABOUT_CLIENT_EMAIL = /e-?mail организации/i;

/** Названия и имена в кавычках о поле не говорят: «ООО Владелец». */
const withoutQuoted = (text: string): string => text.replace(/«[^»]*»/g, '');

/** Сотрудника не выбирали — его поля может не быть на экране. */
const ownerFieldOf = (text: string, hasEmployee: boolean): StartField => {
    if (EMAIL.test(text)) return 'ownerEmail';
    if (/сотрудник/i.test(text)) {
        return hasEmployee ? 'ownerEmployee' : 'ownerEmail';
    }
    if (/фамили/i.test(text)) return 'ownerLastName';
    if (/(^|[^а-яё])им(я|ени)(?![а-яё])/i.test(text)) return 'ownerFirstName';
    return 'ownerEmail';
};

const clientFieldOf = (text: string, mode: StartClientMode): StartField => {
    if (EMAIL.test(text)) return mode === 'new' ? 'email' : 'client';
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
 * Отказ сервера у того поля, о котором он говорит: поле названо только
 * словами. 409 без слов о владельце — портал чужой организации, то есть
 * домен. Прочие ошибки — под формой.
 */
export const startServerError = (
    error: unknown,
    {
        mode,
        withOwner,
        ownerEmployee,
    }: Pick<StartForm, 'mode' | 'withOwner' | 'ownerEmployee'>,
): StartServerError => {
    const raw = russianApiErrorText(error, CONNECT_ERROR_TEXT);
    const text = raw.replace(OWNER_PREFIX, '');
    const status = statusOf(error);
    if (status !== 400 && status !== 409) return { field: null, text };

    const words = withoutQuoted(text);
    if (mode === 'new' && ABOUT_CLIENT_EMAIL.test(words)) {
        return { field: 'email', text };
    }
    if (withOwner && (text !== raw || ABOUT_OWNER.test(words))) {
        const field = ownerFieldOf(words, ownerEmployee !== NO_EMPLOYEE);
        return { field, text };
    }
    return {
        field: status === 409 ? 'domain' : clientFieldOf(words, mode),
        text,
    };
};
