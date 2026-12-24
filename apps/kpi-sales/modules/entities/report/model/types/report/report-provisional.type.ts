/**
 * Предварительные цифры событий на экране (отчёт по частям, промежуточный
 * ответ сервера status `partial`): итог ещё считается и придёт следом.
 * Зеркало полей ответа бэка (kpi-report-sales, report/dto/
 * kpi-report-response.dto.ts: dataAsOf, pending, generatedAt).
 */
export interface ReportProvisional {
    /**
     * Цифры хранилища на этот момент (ISO 8601, UTC): дочитка свежих записей
     * ещё идёт. null — цифры свежие, не хватает только колонок `pending`.
     */
    dataAsOf: string | null;
    /**
     * Колонки (код показателя), которые ещё считаются: их число не
     * показывается — на экране «…», а не ноль.
     */
    pending: string[];
    /** Когда сервер записал эти цифры (ISO 8601); null — не прислал. */
    generatedAt: string | null;
}
