import type {
    CallingStatisticItemDto,
    CallingStatisticResponseDto,
} from '@workspace/nest-kpi-report-sales-api';

export const CALLING_POLL_INTERVAL_MS = 1500;
export const CALLING_WAIT_LIMIT_MS = 180_000;

interface WaitCallingStatisticsDeps {
    /** Запрос очереди; true — посчитать заново, минуя сохранённый ответ. */
    request: (forceRefresh: boolean) => Promise<CallingStatisticResponseDto>;
    sleep?: (ms: number) => Promise<void>;
    now?: () => number;
}

const defaultSleep = (ms: number) =>
    new Promise<void>(resolve => setTimeout(resolve, ms));

/**
 * Дождаться статистики звонков от очереди kpi-report-sales, повторяя запрос.
 *
 * Сокет приложения подключён к kpi-report-service, поэтому событие «готово»
 * от kpi-report-sales сюда не приходит. Повторный запрос второй расчёт не
 * ставит: бэк узнаёт идущую задачу по периоду и составу отдела.
 *
 * Ошибка в самом первом ответе — сохранённый итог прошлой попытки (бэк
 * держит его две минуты), поэтому один раз просим посчитать заново.
 */
export const waitCallingStatistics = async ({
    request,
    sleep = defaultSleep,
    now = Date.now,
}: WaitCallingStatisticsDeps): Promise<CallingStatisticItemDto[]> => {
    const deadline = now() + CALLING_WAIT_LIMIT_MS;

    let response = await request(false);
    if (response.status === 'error') response = await request(true);

    while (response.status === 'queued') {
        if (now() >= deadline) {
            throw new Error('Статистика звонков не посчиталась вовремя');
        }
        await sleep(CALLING_POLL_INTERVAL_MS);
        response = await request(false);
    }

    if (response.status === 'error') {
        throw new Error(
            response.message || 'Статистика звонков не посчиталась',
        );
    }
    return response.data ?? [];
};
