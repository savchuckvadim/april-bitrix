import type { ApiErrorTexts } from '@/modules/entities/pbx/lib/api-error-text';

/** Форма вебхука портала. */
export const WEBHOOK_KEY_TEXT = {
    label: 'Входящий вебхук Битрикс24',
    hint: 'Скопируйте адрес целиком: Битрикс24 → «Разработчикам» → «Другое» → «Входящий вебхук». Вебхук должен быть создан администратором портала.',
    replaceHint: 'Новый вебхук заменит сохранённый.',
    save: 'Сохранить вебхук',
    saving: 'Сохраняем…',
    saved: 'Вебхук сохранён',
    savedHint: 'Теперь нажмите «Проверить вебхук».',
} as const;

/** Что не так с введённым вебхуком. */
export const WEBHOOK_INPUT_ERROR = {
    empty: 'Вставьте адрес вебхука.',
    format: 'Вебхук должен быть вида https://портал.bitrix24.ru/rest/1/код/ — скопируйте адрес входящего вебхука из Битрикс24.',
    otherPortal: (actual: string, expected: string): string =>
        `Вебхук ведёт на другой портал (${actual}), а нужен ${expected}.`,
} as const;

/** Ошибки сохранения, если сервер не ответил по-русски. */
export const WEBHOOK_SAVE_ERROR: ApiErrorTexts = {
    forbidden: 'Нет прав менять ключи портала.',
    unauthorized: 'Сессия админки истекла — войдите заново.',
    notFound: 'Портал не найден.',
    badRequest: 'Сервер не принял вебхук — проверьте адрес.',
    network: 'Сервер админки не отвечает — попробуйте позже.',
    // status — код ответа сервера.
    other: status => `Вебхук не сохранился: ошибка сервера (код ${status}).`,
    unknown: 'Вебхук не сохранился.',
};
