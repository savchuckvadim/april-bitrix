import { EVENT_TAGS_TEXT } from '../consts/event-tags.const';
import {
    PORTAL_APP_SETTING_EDITOR,
    type PortalAppSettingDescriptor,
    type PortalAppSettingValue,
} from '../model';
import { eventTagRowError, parseEventTagRows } from './event-tags';
import { checkJsonText } from './setting-json';

/**
 * Черновик, который нельзя сохранять: битый JSON настройки с редактором или
 * строка каталога признаков с ошибкой. Сервер такое отклонит (JSON) или
 * молча выбросит (строку признака) — «Сохранить» выключается заранее, с
 * подсказкой, какая настройка мешает.
 */
export interface SettingDraftProblem {
    code: string;
    name: string;
    message: string;
}

/** Ошибка значения настройки с редактором; null — сохранять можно. */
export const settingDraftError = (
    descriptor: Pick<PortalAppSettingDescriptor, 'editor'>,
    value: PortalAppSettingValue | undefined,
): string | null => {
    if (!descriptor.editor || typeof value !== 'string') return null;
    const json = checkJsonText(value).error;
    if (json) return json;
    if (descriptor.editor !== PORTAL_APP_SETTING_EDITOR.eventTags) return null;
    const rows = parseEventTagRows(value);
    if (rows === null) return EVENT_TAGS_TEXT.invalidJson;
    for (let index = 0; index < rows.length; index += 1) {
        const error = eventTagRowError(rows, index);
        if (error) return `Признак №${index + 1}: ${error}`;
    }
    return null;
};

/** Проблемы черновика блока — только по изменённым ключам. */
export const settingDraftProblems = (
    settings: readonly PortalAppSettingDescriptor[],
    draft: Readonly<Record<string, PortalAppSettingValue>>,
): SettingDraftProblem[] =>
    settings.flatMap(descriptor => {
        if (!(descriptor.code in draft)) return [];
        const message = settingDraftError(descriptor, draft[descriptor.code]);
        return message
            ? [{ code: descriptor.code, name: descriptor.name, message }]
            : [];
    });
