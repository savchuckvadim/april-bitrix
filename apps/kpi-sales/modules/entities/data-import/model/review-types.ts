import type {
    DataImportCompanyMatches,
    DataImportMatchVia,
    DataImportPreviewCompany,
} from './types';

// Ответы ручек, которых ещё нет в generated-клиенте (пакет не пересобираем:
// его правка выкладывает все фронты). Совпадают с DTO бэка
// kpi-report-sales: data-import-columns.dto, data-import-employees.dto,
// DataImportMergeTargetDto.

/** Сущность Битрикса, куда уходит колонка. */
export type DataImportDestinationEntity = 'company' | 'contact' | 'requisite';

/** Что будет с одним назначением колонки. */
export type DataImportDestinationOutcome = 'write' | 'no_field' | 'unchecked';

/** Почему поля нет: нет совсем, другого типа, не подключено к загрузке. */
export type DataImportDestinationProblem = 'missing' | 'wrong_type' | 'not_connected';

/** Итог колонки файла. */
export type DataImportColumnOutcome = 'write' | 'no_field' | 'unchecked' | 'unrecognized' | 'empty';

/** Одно место в Битриксе, куда уходят значения колонки. */
export interface DataImportColumnDestination {
    entity: DataImportDestinationEntity;
    fieldTitle: string;
    /** UF-имя поля компании портала; стандартное поле или поля нет — null. */
    fieldName: string | null;
    outcome: DataImportDestinationOutcome;
    problem: DataImportDestinationProblem | null;
}

/** Колонка файла напротив того, куда она запишется. */
export interface DataImportColumnRow {
    header: string;
    key: string | null;
    /** Наша колонка (как в шаблоне); не распознали — null. */
    title: string | null;
    filledRows: number | null;
    outcome: DataImportColumnOutcome;
    destinations: DataImportColumnDestination[];
}

/** GET data-import/:importId/columns. */
export interface DataImportColumns {
    /** false — портал не ответил, поля компании не проверены. */
    portalChecked: boolean;
    columns: DataImportColumnRow[];
}

/** Сотрудник портала — кандидат в ответственные (GET data-import/employees). */
export interface DataImportEmployee {
    id: number;
    name: string;
    position: string | null;
    departments: string[];
}

/** Куда допишем компанию при «Дописать» (поле ответа с 13.12.2026). */
export interface DataImportMergeTarget {
    companyId: number;
    via: DataImportMatchVia;
    title: string | null;
    /** Компания нашлась через совпавший контакт — он; иначе null. */
    contact: { id: number; title: string | null } | null;
    /** Сколько компаний портала подходят; выбрана первая. */
    candidates: number;
}

/**
 * Компания с совпадениями и целью дописывания. undefined — бэк ещё без
 * этого поля: решение показываем без «куда допишем».
 */
export type DataImportCompanyMatchesView = DataImportCompanyMatches & {
    mergeTarget?: DataImportMergeTarget | null;
};

/**
 * Контакт предпросмотра с конкурентом и суммой его строки. Полей нет —
 * загрузка разобрана до их появления.
 */
export type DataImportPreviewContactView = DataImportPreviewCompany['contacts'][number] &
    Partial<Pick<DataImportPreviewCompany, 'amount' | 'currency' | 'competitors'>>;
