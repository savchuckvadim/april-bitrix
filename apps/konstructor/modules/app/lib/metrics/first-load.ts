import {
    createFirstLoadSender,
    createFirstLoadTracker,
    FIRST_LOAD_FRONT,
} from '@workspace/app-metrics';
import {
    $api,
    getPortalSessionToken,
} from '@workspace/nest-konstructor-api';

/** Замер «от открытия до первых цифр» конструктора — один на документ. */
export const firstLoad = createFirstLoadTracker({
    front: FIRST_LOAD_FRONT.konstructor,
    send: createFirstLoadSender({
        baseUrl: () => $api.defaults.baseURL,
        getToken: getPortalSessionToken,
    }),
});

/**
 * Меряем только вход из фрейма (корень приложения) в боевой сборке: в
 * разработке и на внутренних страницах решения о первом экране нет.
 */
const isMeasured = (): boolean => {
    if (process.env.NODE_ENV !== 'production') return false;
    const pathname = globalThis.location?.pathname;
    if (pathname === undefined) return false;
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
    return pathname.slice(basePath.length).replace(/\//g, '') === '';
};

export const startFirstLoad = (): void => {
    if (isMeasured()) firstLoad.start();
};
