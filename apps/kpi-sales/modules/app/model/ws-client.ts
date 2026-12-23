import { WSClient } from '@workspace/ws';

/**
 * Синглтон WS-клиента вынесен из `store.ts` намеренно.
 *
 * `store.ts` при инициализации собирает rootReducer и регистрирует listeners,
 * то есть тянет за собой половину модулей приложения. Если те же модули
 * импортируют из него `getWSClient`, получается цикл: часть графа
 * инициализируется, когда неймспейс стора ещё не заполнен, и на публичной
 * странице /share это падало в `Cannot read properties of undefined`.
 * Отдельный листовой модуль цикл исключает.
 */
let wsClient: WSClient | undefined;

/**
 * WS живёт на том же сервере, что и API kpi-report-sales (socket.io
 * gateway внутри приложения) — хост совпадает с базой api-пакета.
 */
const resolveWsHost = () =>
    process.env.NEXT_PUBLIC_KPI_SALES_API_URL || 'http://localhost:3000/';

/**
 * Подключить сокет — сразу после старта фрейма, до пользователя и сессии:
 * клиент их не использует (авторизации у сокета нет, запросы очереди несут
 * только его socketId). Пользователь в конструктор не передаётся — его к
 * этому моменту ещё нет.
 *
 * Повторная инициализация (перезапуск приложения) отдаёт тот же сокет:
 * обработчики событий очереди навешаны на него один раз.
 */
export const initWSClient = (domain: string) => {
    if (!wsClient) wsClient = new WSClient(0, domain, resolveWsHost());
    return wsClient;
};

export const getWSClient = (): WSClient => {
    if (!wsClient) throw new Error('WSClient not initialized');
    return wsClient;
};
