import type { StatusTone } from '@workspace/april-ui/tones';
import type {
    DataImportColumnDestination,
    DataImportColumnOutcome,
    DataImportColumnRow,
    DataImportDestinationEntity,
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

/** Раздел настроек полей в Битриксе; у реквизита своих полей портала нет. */
const FIELD_SECTION: Readonly<Record<DataImportDestinationEntity, string | null>> = {
    company: 'CRM_COMPANY',
    contact: 'CRM_CONTACT',
    requisite: null,
};

/** Настройки поля компании или контакта портала в Битриксе. */
export const fieldSettingsUrl = (
    domain: string,
    entity: DataImportDestinationEntity,
    fieldName: string,
): string | null => {
    const section = FIELD_SECTION[entity];
    return section
        ? `https://${domain}/crm/configs/fields/${section}/edit/${encodeURIComponent(fieldName)}/`
        : null;
};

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
            ? fieldSettingsUrl(domain, destination.entity, destination.fieldName)
            : null,
});

/** Заполненность колонки строкой; неизвестна — null. */
export const columnFilledText = (row: DataImportColumnRow): string | null =>
    row.filledRows === null ? null : T.filled(row.filledRows);
