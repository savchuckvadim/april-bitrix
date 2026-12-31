import type { SupplyFormItem } from '../model/dto';
import type { SupplyDraftFile, SupplyDraftValue } from '../model/types';

/**
 * Файл поля блока «Поставка» (договор, счёт), который уже лежит в Битриксе.
 * `crm.deal.get` отдаёт id и две относительные ссылки с временным ключом:
 * `showUrl` для просмотра и `downloadUrl` для скачивания. Имени файла в ответе
 * нет: его помнит черновик слепка рядом с id. `crm.item.get` (следующий
 * период отдела сервиса) отдаёт `url` для просмотра и `urlMachine` для
 * скачивания приложением.
 */
export interface SupplyStoredFile {
    id: number;
    showUrl: string;
    downloadUrl: string;
    /** Адрес скачивания файла смарта: по нему файл забирает бэк */
    urlMachine?: string;
}

/** Подпись файла, имя которого неизвестно: приложен в карточке сделки или в другом браузере. */
export const SUPPLY_FILE_UNNAMED = 'Файл приложен';

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/** Значение файлового поля сделки или смарта → файл; пусто или не файл — null. Множественное поле отдаёт последний файл. */
export const supplyStoredFileOf = (raw: unknown): SupplyStoredFile | null => {
    const value: unknown = Array.isArray(raw) ? raw[raw.length - 1] : raw;
    if (typeof value !== 'object' || value === null) return null;
    const { id, showUrl, downloadUrl, url, urlMachine } = value as Record<string, unknown>;
    const fileId = Number(id);
    if (!Number.isInteger(fileId) || fileId <= 0) return null;
    return {
        id: fileId,
        showUrl: text(showUrl) || text(url),
        downloadUrl: text(downloadUrl),
        ...(text(urlMachine) ? { urlMachine: text(urlMachine) } : {}),
    };
};

/** Запись черновика про файл: имя и id файла, к которому оно относится. */
export const isSupplyDraftFile = (value: unknown): value is SupplyDraftFile =>
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { fileId?: unknown }).fileId === 'number' &&
    typeof (value as { name?: unknown }).name === 'string';

/** Имя файла из черновика; файл в сделке уже другой — имени нет. */
const fileNameOf = (stored: SupplyStoredFile, draft: SupplyDraftValue | undefined): string =>
    isSupplyDraftFile(draft) && draft.fileId === stored.id && draft.name.trim() ? draft.name : SUPPLY_FILE_UNNAMED;

/**
 * Значение поля формы с файлом из сделки. Уходит на бэк как есть: по
 * `downloadUrl` он забирает файл в заявку, `name` печатает в отчёте.
 */
export const supplyFileValue = (
    stored: SupplyStoredFile,
    draft: SupplyDraftValue | undefined,
): SupplyFormItem['value'] => ({ ...stored, name: fileNameOf(stored, draft) });

/** Файл, который стоит в поле формы: из сделки; приложенный в этой сессии (имя строкой) или пусто — null. */
export const supplyFileOfItem = (item: SupplyFormItem): (SupplyStoredFile & { name: string }) | null => {
    const stored = item.type === 'file' ? supplyStoredFileOf(item.value) : null;
    if (!stored) return null;
    const name = text((item.value as { name?: unknown }).name);
    return { ...stored, name: name || SUPPLY_FILE_UNNAMED };
};

/** Имя приложенного файла для экрана; файла нет — пусто. */
export const supplyFileNameOf = (item: SupplyFormItem): string =>
    typeof item.value === 'string' ? item.value : (supplyFileOfItem(item)?.name ?? '');

/**
 * Ссылка для менеджера: адрес просмотра на портале без временного ключа, файл
 * откроется под его входом в Битрикс. Адрес чужого домена не открываем — null.
 */
export const supplyFileHref = (domain: string, stored: SupplyStoredFile | null): string | null => {
    const path = stored?.showUrl || stored?.downloadUrl;
    if (!domain || !path) return null;
    try {
        const portal = new URL(`https://${domain}`);
        const url = new URL(path, portal);
        if (url.origin !== portal.origin) return null;
        url.searchParams.delete('auth');
        return url.toString();
    } catch {
        return null;
    }
};
