import { FIRST_LOAD_STAGE } from '@workspace/app-metrics';
import { Bitrix } from '@workspace/bitrix';
import type { BXUser } from '@workspace/bx';

type BitrixStartUser = Parameters<typeof Bitrix.start>[1];
import {
    IS_PROD,
    TESTING_DOMAIN,
    TESTING_USER,
} from '../../consts/app-global';
import { appActions } from '../../model/AppSlice';
import type { AppDispatch } from '../../model/store';
import { initWSClient } from '../../model/ws-client';
import { firstLoad } from '../metrics/first-load';
import { bootstrapPortalSession } from '../portal-session/portal-session';

/** Код ошибки инициализации «не во фрейме Bitrix в PROD». */
export const NON_AUTH_ERROR = 'nonauth';

/** Код ошибки инициализации «во фрейме Битрикс не отдал пользователя или домен». */
export const NO_FRAME_USER_ERROR = 'nouser';

/**
 * Boot-последовательность (Alfacentr-паттерн: тонкий thunk + этот util).
 *
 * `Bitrix.start` с deferUser: фрейм поднят — домен и auth-данные уже
 * известны, user.current грузится рядом. Поэтому дальше ПАРАЛЛЕЛЬНО:
 * пользователь фрейма (браузер → Битрикс) и сессия портала (бэк → Битрикс,
 * ей нужны только auth-данные фрейма). Раньше они шли подряд — два
 * обращения к медленному порталу одно за другим.
 *
 * Сокет подключается сразу после старта фрейма: к моменту запроса отчёта он
 * уже на связи, и «готово» из очереди не ждёт опроса раз в 7 с. Клиенту
 * сокета ни пользователь, ни токен сессии не нужны.
 *
 * Во фрейме без пользователя или домена — ошибка с «Обновить», тестовые
 * константы не подставляются (strictUser). Вне фрейма в PROD — nonauth.
 * Дальнейшие загрузки (структура отделов и сохранённый фильтр → отчёт) —
 * через listeners, реагирующие на setAppData; этот util о них не знает.
 */
export const appInit = async (dispatch: AppDispatch) => {
    const bitrix = await Bitrix.start(
        TESTING_DOMAIN,
        TESTING_USER as unknown as BitrixStartUser,
        // Во фрейме запасного пользователя не подставляем (см. NO_FRAME_USER_ERROR).
        { deferUser: true, strictUser: true },
    );
    firstLoad.mark(FIRST_LOAD_STAGE.bitrixStarted);
    const { domain: authDomain, inFrame } = bitrix.api.getInitializedData();

    if (!inFrame && IS_PROD) {
        // Открыли не из Битрикса — это не загрузка отчёта, не меряем.
        firstLoad.cancel();
        dispatch(
            appActions.setInitializedError({ errorMessage: NON_AUTH_ERROR }),
        );
        return;
    }

    // Во фрейме без домена тестовый не подставляем: нужна перезагрузка.
    if (inFrame && !authDomain) {
        dispatch(
            appActions.setInitializedError({ errorMessage: NO_FRAME_USER_ERROR }),
        );
        return;
    }

    const domain = authDomain || TESTING_DOMAIN;
    if (!inFrame) {
        console.info(`app-init: вне фрейма Bitrix — dev-режим (${domain})`);
    }

    // WS-коннект к kpi-report-sales (события очереди ловят listeners).
    initWSClient(domain);

    // Portal-context сессия kpi-report-sales: Bearer на все запросы к бэку.
    // Вне фрейма ничего не делает; ошибка обмена — fail-open (см. модуль).
    // Уходит сразу, параллельно с user.current, но ждём её отдельно — после
    // проверки пользователя: экран «Обновить» не должен ждать обмена сессии
    // (на медленном портале он идёт до 15 с).
    const session = bootstrapPortalSession(bitrix.api).catch(() => false);
    void session.then(() => firstLoad.mark(FIRST_LOAD_STAGE.sessionReady));
    const authUser = await bitrix.api.whenUser();

    // Во фрейме без пользователя тестовые константы не нужны: иначе сервер
    // отдал бы цифры тестового сотрудника. Они — только для dev вне фрейма.
    if (inFrame && !authUser) {
        dispatch(
            appActions.setInitializedError({ errorMessage: NO_FRAME_USER_ERROR }),
        );
        return;
    }

    // Запросы к бэку уходят после setAppData — токен к тому моменту выставлен.
    await session;

    const user = (authUser ?? TESTING_USER) as unknown as BXUser;

    // Триггер для listeners (структура ∥ фильтр → отчёт, user-report WS).
    dispatch(appActions.setAppData({ domain, user }));
};
