import type {
    BXUserDto,
    KpiDigestCallsDto,
    KpiDigestCatalogDto,
    KpiDigestCatalogItemDto,
    KpiDigestCatalogItemDtoGroup,
    KpiDigestCountDto,
    KpiDigestCountersDto,
    KpiDigestDirectionDto,
    KpiDigestEmployeeDto,
    KpiDigestFiltersDto,
    KpiDigestFiltersDtoKind,
    KpiDigestEntityRefDto,
    KpiDigestPresentationDto,
    KpiDigestPresentationDtoDayStatus,
    KpiDigestPresentationsDto,
    KpiDigestSaleDto,
    KpiDigestSalePresentationDto,
    KpiDigestHourDto,
    KpiDigestRecordDto,
    KpiDigestReportDto,
    KpiDigestRequestDto,
    KpiDigestResponseDto,
    KpiDigestResponseDtoStatus,
    KpiDigestSummaryDto,
} from '@workspace/nest-kpi-report-sales-api';
import type { DigestTasksCounters, DigestTasksMeta } from './digest-tasks.types';

export * from './digest-tasks.types';

/**
 * Доменные алиасы generated DTO дневного дайджеста
 * (back/apps/kpi-report-sales/src/digest/dto) — бэк-переименования
 * локализуются здесь, UI и хуки импортируют только эти имена.
 */

export type DigestPeriodKind = KpiDigestFiltersDtoKind;
export type DigestResponseStatus = KpiDigestResponseDtoStatus;
export type DigestTypeGroup = KpiDigestCatalogItemDtoGroup;
export type DigestBXUser = BXUserDto;

/** Счётчик с разбивкой по типам событий (код item'а → количество). */
export type DigestCount = KpiDigestCountDto;

/** Одна запись списка sales_kpi в компактном виде (событие менеджера). */
export type DigestRecord = KpiDigestRecordDto;

export type DigestHour = KpiDigestHourDto;
export type DigestDirection = KpiDigestDirectionDto;

/** Фактические звонки сотрудника за день (voximplant). */
export type DigestCalls = KpiDigestCallsDto;

/** Счётчики дня по событиям списка. */
export type DigestCounters = KpiDigestCountersDto;

/**
 * Строка сотрудника. tasks — задачи Битрикса за день (поле ответа бэка,
 * которого ещё нет в generated-типе): нет поля — старый бэк, null — задачи
 * не считались.
 */
export type DigestEmployee = KpiDigestEmployeeDto & {
    tasks?: DigestTasksCounters | null;
};

/** Сводка по всем ответственным портала (база «Ø все»). */
export type DigestSummary = KpiDigestSummaryDto & {
    tasks?: DigestTasksCounters | null;
};

/** Презентации и продажи дня (сделки «ОП Презентации» / «ОП Основная»). */
export type DigestEntityRef = KpiDigestEntityRefDto;
export type DigestPresentation = KpiDigestPresentationDto;
export type DigestPresDayStatus = KpiDigestPresentationDtoDayStatus;
export type DigestPresentations = KpiDigestPresentationsDto;
export type DigestSale = KpiDigestSaleDto;
export type DigestSalePresentation = KpiDigestSalePresentationDto;

export type DigestCatalogItem = KpiDigestCatalogItemDto;
export type DigestCatalog = KpiDigestCatalogDto;
/** Отчёт дня; tasksMeta — метаданные задач (нет поля — старый бэк). */
export type DigestReport = Omit<KpiDigestReportDto, 'employees' | 'summary'> & {
    employees: DigestEmployee[];
    summary: DigestSummary;
    tasksMeta?: DigestTasksMeta;
    /** Самая ранняя сборка частей ответа (ISO); нет поля или null — старый бэк. */
    dataAsOf?: string | null;
};
export type DigestFilters = KpiDigestFiltersDto;
export type DigestRequest = KpiDigestRequestDto;
export type DigestResponse = KpiDigestResponseDto;
