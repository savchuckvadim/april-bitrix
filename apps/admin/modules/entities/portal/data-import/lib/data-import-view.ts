import type { ComboboxOption } from '@workspace/april-ui/fields';
import { DATA_IMPORT_LIMIT_CODES, DATA_IMPORT_STATUS_VIEW } from '../consts/data-import.const';
import type {
    DataImportColumn,
    DataImportFieldRow,
    DataImportFieldStatus,
    DataImportInstallRequest,
    DataImportMappingRequest,
} from '../model';

/** Подпись, цвет и подсказка статуса; незнакомый статус — нейтрально. */
export const statusView = (status: DataImportFieldStatus | string) =>
    DATA_IMPORT_STATUS_VIEW[status as DataImportFieldStatus] ?? {
        label: 'Неизвестное состояние',
        tone: 'neutral' as const,
        hint: '',
    };

/**
 * Страница поля компании в настройках CRM портала (там поле правят и
 * удаляют): `https://<домен>/crm/configs/fields/CRM_COMPANY/edit/<UF_…>/`.
 */
export const bitrixCompanyFieldUrl = (
    domain: string,
    fieldName: string,
): string => {
    const host = domain
        .trim()
        .replace(/^https?:\/\//i, '')
        .replace(/\/+$/, '');
    return `https://${host}/crm/configs/fields/CRM_COMPANY/edit/${encodeURIComponent(fieldName)}/`;
};

/** Поле портала, которое показывается в строке. */
export interface DataImportShownField {
    fieldName: string;
    /** Название; поля на портале нет — null. */
    title: string | null;
    /** Наше поле (а не сопоставленное поле клиента). */
    own: boolean;
    /** Поле есть на портале — ссылка на него имеет смысл. */
    onPortal: boolean;
}

/**
 * Что показать в колонке «Поле на портале»: сопоставление главнее нашего
 * поля; наше — только если оно есть на портале.
 */
export const shownField = (
    row: DataImportFieldRow,
): DataImportShownField | null => {
    if (row.mapping) {
        return {
            fieldName: row.mapping.fieldName,
            title: row.mapping.title,
            own: false,
            onPortal: row.mapping.exists,
        };
    }
    if (row.ownField?.onPortal) {
        return {
            fieldName: row.ownField.fieldName,
            title: row.ownField.name,
            own: true,
            onPortal: true,
        };
    }
    return null;
};

/** Какие действия доступны в строке. */
export interface DataImportRowActions {
    map: boolean;
    unmap: boolean;
    install: boolean;
}

export const rowActions = (
    row: DataImportFieldRow,
    busy = false,
): DataImportRowActions => ({
    map: !busy && row.candidates.length > 0,
    unmap: !busy && row.mapping !== null,
    install: !busy && row.canInstall && row.ownField !== null,
});

/** Текст подтверждения установки нашего поля. */
export const installConfirmText = (
    domain: string,
    row: DataImportFieldRow,
): string =>
    `На портал ${domain} будет добавлено поле «${row.ownField?.name ?? row.label}» для колонки «${row.label}».`;

/** Запрос сопоставления: UF-имя — сопоставить, null — убрать. */
export const buildMappingRequest = (
    domain: string,
    column: DataImportColumn,
    fieldName: string | null,
): DataImportMappingRequest => ({
    domain,
    column,
    fieldName: fieldName?.trim() ? fieldName.trim() : null,
});

export const buildInstallRequest = (
    domain: string,
    column: DataImportColumn,
): DataImportInstallRequest => ({ domain, column });

/** Подходящие поля портала → варианты выбора (код — второстепенной подписью). */
export const candidateOptions = (row: DataImportFieldRow): ComboboxOption[] =>
    row.candidates.map(candidate => ({
        value: candidate.fieldName,
        label: candidate.title,
        hint: candidate.fieldName,
        keywords: [candidate.fieldName],
    }));

/** Настройки лимитов загрузки из блока kpi-sales — в порядке показа. */
export const pickLimitDescriptors = <T extends { code: string }>(
    settings: readonly T[] | undefined,
): T[] =>
    DATA_IMPORT_LIMIT_CODES.flatMap(code => {
        const found = settings?.find(item => item.code === code);
        return found ? [found] : [];
    });
