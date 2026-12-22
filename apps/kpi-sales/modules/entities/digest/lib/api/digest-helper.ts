import { getSalesReport } from '@workspace/nest-kpi-report-sales-api';
import type { DigestRequest, DigestResponse } from '../../model';

/**
 * Тело запроса дайджеста. Поле `autoRefresh` бэк принимает, но в сгенерированном
 * клиенте его ещё нет — расширяем тип локально (клиент не регенерируем).
 * `autoRefresh: true` — тихое автообновление открытого экрана: бэк считает
 * его фоном (с паузами); без поля бэк считает, что ответа ждёт человек.
 */
export type DigestRequestBody = DigestRequest & { autoRefresh?: boolean };

/**
 * Дневной дайджест — единственное место импорта generated-клиента
 * (POST /api/kpi-report/digest/get, тег «Sales Report»). Конверт
 * ready|queued|error: при queued результат приходит по WS
 * kpi-report:digest:done на socketId запроса либо повторным POST.
 */
export class DigestHelper {
    private api: ReturnType<typeof getSalesReport>;

    constructor() {
        this.api = getSalesReport();
    }

    async get(dto: DigestRequestBody): Promise<DigestResponse> {
        return await this.api.kpiDigestGetDigest(dto);
    }
}
