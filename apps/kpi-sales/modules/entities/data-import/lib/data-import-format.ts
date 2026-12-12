import type { DataImportMatch, DataImportMatchVia } from '../model/types';
import { DATA_IMPORT_TEXT } from './data-import.texts';

/** Число по-русски: 12 345. */
export const formatImportCount = (value: number): string => value.toLocaleString('ru-RU');

/** Дата и время по-русски: «12.12.2026, 14:05»; кривое значение — как есть. */
export const formatImportDateTime = (iso: string): string => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

/** Процент 0–100 целым числом. */
export const clampPercent = (value: number | null | undefined): number =>
    Math.max(0, Math.min(100, Math.round(value ?? 0)));

/** Ход в штуках: «120 из 400». */
export const formatImportDone = (done: number, total: number): string =>
    `${formatImportCount(done)} ${DATA_IMPORT_TEXT.write.progressOf} ${formatImportCount(total)}`;

/** Признак совпадения по-русски. */
export const matchViaLabel = (via: DataImportMatchVia): string => DATA_IMPORT_TEXT.via[via];

/** Ссылка на компанию или контакт портала. */
export const bitrixEntityUrl = (
    domain: string,
    entityType: DataImportMatch['entityType'],
    id: number,
): string =>
    entityType === 'COMPANY'
        ? `https://${domain}/crm/company/details/${id}/`
        : `https://${domain}/crm/contact/details/${id}/`;

/** Имя сотрудника по Bitrix-id; не нашли в структуре — «Сотрудник 12». */
export const employeeName = (
    names: ReadonlyMap<string, string>,
    id: string | number | null | undefined,
): string | null => {
    if (id === null || id === undefined || id === '') return null;
    return names.get(String(id)) ?? DATA_IMPORT_TEXT.employee(id);
};

/**
 * Подпись прошлой загрузки без её номера (номер — служебный): «файл.xlsx,
 * загрузка от 12.12.2026, 14:05»; загрузки нет в списке портала — «прошлая
 * загрузка».
 */
export const pastImportLabel = (
    known: { fileName: string; createdAt: string } | null | undefined,
): string =>
    known
        ? `${known.fileName}, ${DATA_IMPORT_TEXT.duplicates.fromImportsItem} ${formatImportDateTime(known.createdAt)}`
        : DATA_IMPORT_TEXT.duplicates.pastImport;
