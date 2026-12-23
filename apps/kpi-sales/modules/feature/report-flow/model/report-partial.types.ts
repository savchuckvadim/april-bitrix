import type { KpiReportGetResponseDto } from '@workspace/nest-kpi-report-sales-api';
import type { CalculationInfo } from '@/modules/shared/lib/calculation-info/calculation-info';
import type { ReportData } from '@/modules/entities/report/model/types/report/report-type';

/*
 * KPI-отчёт по частям — локальные типы до перегенерации orval-клиента.
 * Зеркало контракта бэка (back/apps/kpi-report-sales/src/report:
 * constants/report-progressive.const.ts, dto/kpi-report-response.dto.ts,
 * cache/report-done-payload.util.ts). Та же схема, что у дайджеста: запрос
 * с `progressive: true`; пока итог считается, может прийти status `partial`
 * (на повторный POST и WS-событием kpi-report:partial) — цифры уже есть, но
 * предварительные; итог — как раньше, status ready / kpi-report:done.
 */

/** Статус промежуточного ответа: в конверте POST и в теле WS kpi-report:partial. */
export const REPORT_PARTIAL_STATUS = 'partial' as const;

/** Что делает ответ предварительным (только у status partial). */
export interface ReportPartialFields {
    /**
     * Цифры хранилища на этот момент (ISO 8601, UTC) — на экране «Данные на
     * ЧЧ:ММ — обновляем…»; null — цифры свежие, не хватает только pending.
     */
    dataAsOf?: string | null;
    /** Колонки (код показателя), которые ещё считаются: на экране «…», не ноль. */
    pending?: string[];
}

/**
 * Конверт POST kpi-report/get в режиме очереди: сгенерированный клиент не
 * знает ни status partial, ни его полей, ни сведений о расчёте.
 */
export type KpiReportEnvelope = Omit<KpiReportGetResponseDto, 'status'> &
    CalculationInfo &
    ReportPartialFields & {
        status: KpiReportGetResponseDto['status'] | typeof REPORT_PARTIAL_STATUS;
    };

/**
 * Промежуточный ответ: конверт POST со status partial или тело WS
 * kpi-report:partial (то же, что у kpi-report:done, плюс поля partial;
 * планы по дням — в поле plans, как у итога).
 */
export interface ReportPartialPayload
    extends CalculationInfo,
        ReportPartialFields {
    requestKey: string;
    data?: ReportData[];
}
