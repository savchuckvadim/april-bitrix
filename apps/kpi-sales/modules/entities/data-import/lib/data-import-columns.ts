import type { StatusTone } from '@workspace/april-ui/tones';
import type {
    DataImportColumnDestination,
    DataImportColumnOutcome,
    DataImportColumnRow,
} from '../model/review-types';
import { DATA_IMPORT_PREVIEW_TEXT } from './data-import-preview.texts';

const T = DATA_IMPORT_PREVIEW_TEXT.columns;

/** Итог колонки для показа: подпись, цвет, подсказка «что сделать». */
export interface DataImportColumnOutcomeView {
    label: string;
    tone: StatusTone;
    hint: string | null;
}

const OUTCOME_TONE: Readonly<Record<DataImportColumnOutcome, StatusTone>> = {
    write: 'success',
    no_field: 'warning',
    unchecked: 'muted',
    unrecognized: 'warning',
    empty: 'muted',
};

/** Пишется не во все свои места: часть полей на портале отсутствует. */
export const isColumnPartlyWritten = (row: DataImportColumnRow): boolean =>
    row.outcome === 'write' && row.destinations.some(item => item.outcome === 'no_field');

/** Подпись итога колонки; «запишем частично», если часть полей пропустим. */
export const columnOutcomeView = (row: DataImportColumnRow): DataImportColumnOutcomeView => {
    if (isColumnPartlyWritten(row)) {
        return { label: T.partly, tone: 'warning', hint: T.hints.no_field };
    }
    return {
        label: T.outcomes[row.outcome],
        tone: OUTCOME_TONE[row.outcome],
        hint: T.hints[row.outcome],
    };
};

/** Настройки поля компании портала в Битриксе. */
export const companyFieldSettingsUrl = (domain: string, fieldName: string): string =>
    `https://${domain}/crm/configs/fields/CRM_COMPANY/edit/${encodeURIComponent(fieldName)}/`;

/** Одно назначение колонки для показа. */
export interface DataImportDestinationView {
    /** «Компания → Телефон». */
    text: string;
    /** Сюда не запишем: поля нет или другого типа. */
    skipped: boolean;
    /** Почему пропустим — словами; запишем — null. */
    reason: string | null;
    /** Ссылка на настройки поля портала; стандартное поле — null. */
    url: string | null;
}

export const destinationView = (
    domain: string,
    destination: DataImportColumnDestination,
): DataImportDestinationView => ({
    text: `${T.entity[destination.entity]} → ${destination.fieldTitle}`,
    skipped: destination.outcome === 'no_field',
    reason:
        destination.outcome === 'no_field'
            ? T.problems[destination.problem ?? 'missing']
            : null,
    url:
        destination.fieldName && destination.outcome === 'write'
            ? companyFieldSettingsUrl(domain, destination.fieldName)
            : null,
});

/** Заполненность колонки строкой; неизвестна — null. */
export const columnFilledText = (row: DataImportColumnRow): string | null =>
    row.filledRows === null ? null : T.filled(row.filledRows);
