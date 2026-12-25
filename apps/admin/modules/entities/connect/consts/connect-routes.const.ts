import { CONNECTION_STEP_PARAM } from '@/modules/entities/portal/connection/consts/step-param.const';

/** Доска подключений. */
export const CONNECT_BOARD_PATH = '/connect';

/** Начало подключения: организация и домен портала. */
export const CONNECT_NEW_PATH = '/connect/new';

/** Виджеты приложения: названия, адреса и места — одни на все порталы. */
export const CONNECT_WIDGETS_PATH = '/connect/widgets';

/** Организация, с которой открыта форма: `/connect/new?clientId=<id>`. */
export const CONNECT_CLIENT_PARAM = 'clientId';

export const connectNewHref = (clientId?: number): string =>
    clientId === undefined
        ? CONNECT_NEW_PATH
        : `${CONNECT_NEW_PATH}?${CONNECT_CLIENT_PARAM}=${clientId}`;

/** Мастер портала; без шага он сам откроет первый не сделанный. */
export const connectPortalHref = (portalId: number, step?: string): string => {
    const path = `${CONNECT_BOARD_PATH}/portal/${portalId}`;
    return step === undefined
        ? path
        : `${path}?${CONNECTION_STEP_PARAM}=${step}`;
};
