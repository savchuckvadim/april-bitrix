import type { DataImportPreview, DataImportStatus, DataImportUpload } from '../model/types';
import { writeStartKind } from './data-import-status';

/**
 * Разбор файла, загруженного в этом окне, подходит открытой загрузке — его и
 * показываем без запроса. Чужой (другая загрузка) или нет — null.
 */
export const uploadForImport = (
    importId: string,
    upload: DataImportUpload | null,
): DataImportPreview | null => (upload && upload.importId === importId ? upload : null);

/**
 * Проверку перед записью подгружаем, когда запись можно запустить: проверка
 * дублей готова (или запись остановлена, прервалась, откачена).
 */
export const needsWritePreflight = (status: DataImportStatus | null): boolean =>
    status !== null && writeStartKind(status) !== null;

export interface WritePreflightSources {
    /** Замечания из ответа запуска записи (этого окна). */
    started: readonly string[];
    /** Замечания проверки до запуска. */
    beforeStart: readonly string[];
    /** Запись сейчас можно запустить. */
    canStart: boolean;
    /** Замечания из итога прошлой записи. */
    summary: readonly string[] | undefined;
}

/**
 * Какие замечания показать в карточке записи: ответ запуска свежее всего;
 * до запуска — проверка до запуска; иначе — из итога записи.
 */
export const writePreflightItems = ({
    started,
    beforeStart,
    canStart,
    summary,
}: WritePreflightSources): readonly string[] => {
    if (started.length) return started;
    if (canStart) return beforeStart;
    return summary ?? [];
};
