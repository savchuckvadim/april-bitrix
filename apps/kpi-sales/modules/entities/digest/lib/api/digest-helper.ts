import { getSalesReport } from '@workspace/nest-kpi-report-sales-api';
import type { DigestPresentationsMode, DigestRequest, DigestResponse } from '../../model';

/**
 * Тело запроса дайджеста. Поле `autoRefresh` бэк принимает, но в сгенерированном
 * клиенте его ещё нет — расширяем тип локально (клиент не регенерируем).
 * `autoRefresh: true` — тихое автообновление открытого экрана: бэк считает
 * его фоном (с паузами); без поля бэк считает, что ответа ждёт человек.
 * `progressive: true` — дайджест по частям: после основы и после задач
 * приходит промежуточный ответ (status partial), итог — как раньше; поля
 * в клиенте тоже ещё нет.
 * `presentations` — когда считать презентации и продажи дня: `onDemand` —
 * только готовые из кэша (иначе раздел `deferred`), `now` — сразу (нужны
 * подвкладке «Презентации»/«Продажи»); поля в клиенте тоже ещё нет.
 */
export type DigestRequestBody = DigestRequest & {
    autoRefresh?: boolean;
    progressive?: boolean;
    presentations?: DigestPresentationsMode;
};

/**
 * Дневной дайджест — единственное место импорта generated-клиента
 * (POST /api/kpi-report/digest/get, тег «Sales Report»). Конверт
 * ready|partial|queued|error: при queued/partial результат приходит по WS
 * kpi-report:digest:partial / :done на socketId запроса либо повторным POST.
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
