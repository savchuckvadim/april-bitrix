// Прямой путь: нужны только утилиты разбора ошибки, без бареля сущности.
import {
    aiErrorStatus,
    aiServerMessage,
    isAiTechnicalErrorText,
} from '@/modules/entities/ai-analytics/lib/ai-error.util';

/** Что делали, когда случилась ошибка: от этого зависит запасной текст. */
export type DataImportErrorAction =
    | 'upload'
    | 'template'
    | 'load'
    | 'preview'
    | 'preflight'
    | 'columns'
    | 'employees'
    | 'duplicates'
    | 'write'
    | 'cancel'
    | 'rollback';

const ACTION_FALLBACK: Readonly<Record<DataImportErrorAction, string>> = {
    upload: 'Не удалось проверить файл — попробуйте ещё раз',
    template: 'Не удалось скачать шаблон — попробуйте ещё раз',
    load: 'Не удалось загрузить данные — обновите страницу',
    preview: 'Не удалось показать разбор файла — обновите страницу',
    preflight: 'Не удалось проверить поля портала — проверка повторится при записи',
    columns: 'Не удалось сверить колонки с полями портала — обновите страницу',
    employees: 'Не удалось загрузить сотрудников портала — обновите страницу',
    duplicates: 'Не удалось запустить проверку дублей — попробуйте ещё раз',
    write: 'Не удалось запустить запись — попробуйте ещё раз',
    cancel: 'Не удалось остановить — попробуйте ещё раз',
    rollback: 'Не удалось запустить откат — попробуйте ещё раз',
};

const STATUS_TEXT: Readonly<Record<number, string>> = {
    401: 'Сессия портала устарела — обновите страницу',
    403: 'Это действие вам недоступно: его может выполнить автор загрузки или суперпользователь. В режиме «Смотреть как…» загрузка и запись выключены.',
    404: 'Загрузка не найдена — возможно, прошло больше 7 дней. Загрузите файл заново.',
    409: 'Сейчас это сделать нельзя: состояние загрузки уже изменилось. Обновите страницу.',
    413: 'Файл слишком большой — до 10 МБ. Разбейте таблицу на части.',
};

/**
 * Ошибка ручки загрузки → текст для человека. Бэк отвечает понятными
 * русскими текстами (почему 409, почему 403) — их показываем как есть.
 * Служебные тексты (латиница, «status code», сеть) — нет: вместо них текст по
 * коду ответа, а без кода — запасной текст действия. Коды на экран не идут.
 */
export const dataImportErrorText = (
    error: unknown,
    action: DataImportErrorAction,
): string => {
    const server = aiServerMessage(error);
    if (server && !isAiTechnicalErrorText(server)) return server;
    const status = aiErrorStatus(error);
    if (status !== null && STATUS_TEXT[status]) return STATUS_TEXT[status];
    const own = error instanceof Error ? error.message : '';
    if (own && !isAiTechnicalErrorText(own)) return own;
    return ACTION_FALLBACK[action];
};
