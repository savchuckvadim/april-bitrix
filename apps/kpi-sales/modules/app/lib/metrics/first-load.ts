import {
    createFirstLoadSender,
    createFirstLoadTracker,
    FIRST_LOAD_FRONT,
    FIRST_LOAD_PAGE,
} from '@workspace/app-metrics';
import {
    $api,
    getPortalSessionToken,
} from '@workspace/nest-kpi-report-sales-api';
// Прямой путь к константе: барель фичи тянет UI и стор.
import { REPORT_PAGE_PATH } from '@/modules/feature/report-widget-type/consts/report-type.consts';

/** Замер «от открытия до первых цифр» отчёта — один на документ. */
export const firstLoad = createFirstLoadTracker({
    front: FIRST_LOAD_FRONT.kpiSales,
    send: createFirstLoadSender({
        baseUrl: () => $api.defaults.baseURL,
        getToken: getPortalSessionToken,
    }),
});

/**
 * Приставка боевого адреса `next.april-app.ru/kpi-sales/report`: её срезает
 * nginx, приложение о ней не знает (basePath нет), а в адресе страницы она есть.
 */
const PROXY_PREFIX = /^\/kpi-sales(?=\/|$)/;

/**
 * Меряем только открытие отчёта в боевой сборке: в разработке, на публичной
 * ссылке и на прочих страницах первых цифр отчёта не бывает.
 */
const isMeasured = (): boolean => {
    if (process.env.NODE_ENV !== 'production') return false;
    const pathname = globalThis.location?.pathname
        .replace(PROXY_PREFIX, '')
        .replace(/\/+$/, '');
    return pathname === '' || pathname === REPORT_PAGE_PATH;
};

export const startFirstLoad = (): void => {
    if (!isMeasured()) return;
    firstLoad.start();
    // Вкладка по умолчанию — пока настройки не применили свою.
    firstLoad.setPage(FIRST_LOAD_PAGE.all);
};
