import type { ReportGetFiltersDto } from '@workspace/nest-kpi-report-service-api';

/** Запрос отчёта: портал, период и состав отдела. */
export interface ReportRequest {
    domain: string;
    filters: ReportGetFiltersDto;
    socketId?: string;
}
