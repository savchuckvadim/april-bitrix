import { DATA_IMPORT_ID_PARAM, DATA_IMPORT_NEW_PARAM, DATA_IMPORT_STEP_PARAM } from './data-import.const';
import { isDataImportStep, type DataImportStep } from './data-import-steps';

/**
 * Экран раздела по адресу: список загрузок, новая загрузка, открытая
 * загрузка. step = null — шаг в адресе не задан (или незнаком): его
 * выбирают по состоянию загрузки.
 */
export type DataImportRoute =
    | { screen: 'list' }
    | { screen: 'new' }
    | { screen: 'current'; importId: string; step: DataImportStep | null };

/** Разбор адреса; открытая загрузка важнее «новой». */
export const parseDataImportRoute = (params: { get: (name: string) => string | null }): DataImportRoute => {
    const importId = params.get(DATA_IMPORT_ID_PARAM);
    if (importId) {
        const step = params.get(DATA_IMPORT_STEP_PARAM);
        return { screen: 'current', importId, step: isDataImportStep(step) ? step : null };
    }
    return params.get(DATA_IMPORT_NEW_PARAM) === '1' ? { screen: 'new' } : { screen: 'list' };
};

/** Строка запроса для экрана (без «?»); посторонние параметры сохраняются. */
export const dataImportRouteQuery = (current: string, route: DataImportRoute): string => {
    const params = new URLSearchParams(current);
    [DATA_IMPORT_ID_PARAM, DATA_IMPORT_STEP_PARAM, DATA_IMPORT_NEW_PARAM].forEach(name =>
        params.delete(name),
    );
    if (route.screen === 'new') params.set(DATA_IMPORT_NEW_PARAM, '1');
    if (route.screen === 'current') {
        params.set(DATA_IMPORT_ID_PARAM, route.importId);
        if (route.step) params.set(DATA_IMPORT_STEP_PARAM, route.step);
    }
    return params.toString();
};
