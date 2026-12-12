import type {
    DataImportActorRequestDto,
    DataImportCompanyActionDto,
    DataImportDuplicatesStartRequestDto,
    DataImportSessionGetStatusParams,
} from '@workspace/nest-kpi-report-sales-api';
import type {
    DataImportActor,
    DataImportCompanyAction,
    DataImportWriteForm,
    DataImportWriteRequest,
} from '../model/types';
import {
    DATA_IMPORT_FILE_EXTENSIONS,
    DATA_IMPORT_MAX_FILE_BYTES,
} from './data-import.const';
import { DATA_IMPORT_TEXT } from './data-import.texts';

/**
 * Сборка тел запросов. Сотрудник — всегда реальный пользователь фрейма: бэк
 * сверяет requesterUserId с ключом сессии портала. socketId не шлём: ход
 * приходит в комнату портала, куда страница вступает сама, — с socketId те же
 * события пришли бы дважды.
 */
export const dataImportActorBody = (actor: DataImportActor): DataImportActorRequestDto => ({
    domain: actor.domain,
    requesterUserId: actor.userId,
});

export const dataImportDuplicatesBody = (
    actor: DataImportActor,
    forceRefresh: boolean,
): DataImportDuplicatesStartRequestDto => ({
    ...dataImportActorBody(actor),
    ...(forceRefresh ? { forceRefresh: true } : {}),
});

/** Параметры состояния загрузки: портал и страница списка совпадений (с 1). */
export const dataImportStatusParams = (
    domain: string,
    page: number,
    pageSize: number,
): DataImportSessionGetStatusParams => ({
    domain,
    offset: Math.max(0, page - 1) * pageSize,
    limit: pageSize,
});

/** Ответственные: только целые положительные id, без повторов, в порядке выбора. */
export const toResponsibleIds = (ids: readonly string[]): number[] => {
    const seen = new Set<number>();
    for (const id of ids) {
        const value = Number(id);
        if (Number.isInteger(value) && value > 0) seen.add(value);
    }
    return [...seen];
};

/**
 * Точечные решения: только отличающиеся от решения по умолчанию для
 * совпавших (точечно решают в списке совпадений — это совпавшие компании).
 */
export const toOverrides = (
    overrides: Readonly<Record<string, DataImportCompanyAction>>,
    matchedDefault: DataImportCompanyAction,
): DataImportCompanyActionDto[] =>
    Object.entries(overrides)
        .filter(([, action]) => action !== matchedDefault)
        .map(([groupKey, action]) => ({ groupKey, action }));

/** Ошибка формы записи текстом; всё верно — null. */
export const validateWriteForm = (form: DataImportWriteForm): string | null =>
    toResponsibleIds(form.responsibleIds).length === 0
        ? DATA_IMPORT_TEXT.write.responsiblesRequired
        : null;

export const dataImportWriteBody = (
    actor: DataImportActor,
    form: DataImportWriteForm,
): DataImportWriteRequest => {
    const overrides = toOverrides(form.overrides, form.matchedCompanies);
    return {
        ...dataImportActorBody(actor),
        responsibleIds: toResponsibleIds(form.responsibleIds),
        actions: {
            newCompanies: form.newCompanies,
            matchedCompanies: form.matchedCompanies,
            ...(overrides.length ? { overrides } : {}),
        },
    };
};

/** Проверка файла до отправки: тип и размер; годится — null. */
export const validateImportFile = (file: { name: string; size: number }): string | null => {
    const name = file.name.toLowerCase();
    if (!DATA_IMPORT_FILE_EXTENSIONS.some(ext => name.endsWith(ext))) {
        return DATA_IMPORT_TEXT.upload.badType;
    }
    if (file.size > DATA_IMPORT_MAX_FILE_BYTES) return DATA_IMPORT_TEXT.upload.tooBig;
    return null;
};
