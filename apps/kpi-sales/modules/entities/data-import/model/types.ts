import type {
    DataImportCompanyActionDtoAction,
    DataImportCompanyDto,
    DataImportCompanyDuplicatesDto,
    DataImportDuplicateMatchDto,
    DataImportDuplicateMatchDtoVia,
    DataImportDuplicatesPageDto,
    DataImportDuplicatesSummaryDto,
    DataImportListItemDto,
    DataImportProgressDto,
    DataImportRollbackSummaryDto,
    DataImportRowIssueDto,
    DataImportSavedPreviewResponseDto,
    DataImportSessionDtoStatus,
    DataImportStatusResponseDto,
    DataImportUploadResponseDto,
    DataImportWriteActionsDtoMatchedCompanies,
    DataImportWriteActionsDtoNewCompanies,
    DataImportWriteProgressDto,
    DataImportWriteStartRequestDto,
    DataImportWriteStartResponseDto,
    DataImportWriteSummaryDto,
} from '@workspace/nest-kpi-report-sales-api';

// Доменные алиасы generated DTO: UI и хуки работают только с ними,
// переименование на бэке затронет один файл.

/** Состояние загрузки: загружена, проверка дублей, запись, откат. */
export type DataImportStatus = DataImportSessionDtoStatus;
/** Ответ предпросмотра файла. */
export type DataImportUpload = DataImportUploadResponseDto;
/** Предпросмотр сохранённой загрузки (повторное открытие). */
export type DataImportSavedPreview = DataImportSavedPreviewResponseDto;
/**
 * Что показывает карточка предпросмотра: разбор файла — сразу после загрузки
 * (с пометкой о прошлой загрузке того же файла) или сохранённый.
 */
export type DataImportPreview = DataImportSavedPreview &
    Partial<Pick<DataImportUpload, 'previousUpload'>>;
export type DataImportPreviewCompany = DataImportCompanyDto;
export type DataImportRowIssue = DataImportRowIssueDto;
/** Состояние загрузки целиком: сессия, ход проверки, совпадения, запись. */
export type DataImportState = DataImportStatusResponseDto;
export type DataImportListItem = DataImportListItemDto;
export type DataImportDuplicatesProgress = DataImportProgressDto;
export type DataImportDuplicatesSummary = DataImportDuplicatesSummaryDto;
export type DataImportDuplicatesPage = DataImportDuplicatesPageDto;
export type DataImportCompanyMatches = DataImportCompanyDuplicatesDto;
export type DataImportMatch = DataImportDuplicateMatchDto;
export type DataImportMatchVia = DataImportDuplicateMatchDtoVia;
export type DataImportWriteProgress = DataImportWriteProgressDto;
export type DataImportWriteSummary = DataImportWriteSummaryDto;
export type DataImportRollbackSummary = DataImportRollbackSummaryDto;
export type DataImportWriteRequest = DataImportWriteStartRequestDto;
export type DataImportWriteStarted = DataImportWriteStartResponseDto;

/** Что сделать с компанией: создать, дописать пустые поля, пропустить. */
export type DataImportCompanyAction = DataImportCompanyActionDtoAction;
/** Решение по умолчанию для компаний без совпадений. */
export type DataImportNewAction = DataImportWriteActionsDtoNewCompanies;
/** Решение по умолчанию для компаний, совпавших с порталом. */
export type DataImportMatchedAction = DataImportWriteActionsDtoMatchedCompanies;

/** Кто действует: портал и реальный сотрудник фрейма (сверяется с сессией). */
export interface DataImportActor {
    domain: string;
    userId: string;
}

/** Выбор перед запуском записи. */
export interface DataImportWriteForm {
    /** Bitrix-id ответственных за новые компании (строками, как в выборе). */
    responsibleIds: readonly string[];
    newCompanies: DataImportNewAction;
    matchedCompanies: DataImportMatchedAction;
    /** Точечные решения по компаниям: ключ компании → действие. */
    overrides: Readonly<Record<string, DataImportCompanyAction>>;
}

/** Кто смотрит страницу: от этого зависят кнопки. */
export interface DataImportViewer {
    userId: string;
    /** Реальный пользователь — суперпользователь April. */
    isSuperUser: boolean;
    /** Режим «Смотреть как…»: загрузка и запись закрыты. */
    isViewAs: boolean;
}
