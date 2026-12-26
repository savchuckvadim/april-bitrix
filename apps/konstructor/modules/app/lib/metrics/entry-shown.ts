import {
    FIRST_LOAD_DELIVERY,
    FIRST_LOAD_PAGE,
    FIRST_LOAD_SOURCE,
    FIRST_LOAD_STAGE,
    type FirstLoadPage,
} from '@workspace/app-metrics';
import type { EntryTarget } from '@/modules/processes/konstructor/lib/entry-route.util';
import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';
import { bootLoaderRelease } from '../loader-gate/loader-release';
import { firstLoad } from './first-load';

const ENTRY_PAGE: Partial<Record<EntryTarget, FirstLoadPage>> = {
    [ROUTE_KONSTRUCTOR.START]: FIRST_LOAD_PAGE.start,
    [ROUTE_KONSTRUCTOR.VARIANTS]: FIRST_LOAD_PAGE.variants,
    [ROUTE_KONSTRUCTOR.DOCUMENT]: FIRST_LOAD_PAGE.document,
};

/**
 * Вход решил, что показать: экран — замер закончен, каталог не загрузился —
 * ошибка. `wait` — ждём дальше.
 *
 * Отметка показа ставится, когда экран загрузки снят: во вкладке карточки он
 * может ещё висеть над уже выбранным экраном (ждёт выравнивание фрейма).
 */
export const reportEntryTarget = (target: EntryTarget): void => {
    if (target === 'wait') return;
    if (target === 'catalog-failed') {
        firstLoad.setPage(FIRST_LOAD_PAGE.catalogFailed);
        firstLoad.failed();
        return;
    }
    firstLoad.setPage(ENTRY_PAGE[target] ?? FIRST_LOAD_PAGE.other);
    bootLoaderRelease.whenReleased(() => {
        firstLoad.mark(FIRST_LOAD_STAGE.entryShown);
        firstLoad.shown({
            delivery: FIRST_LOAD_DELIVERY.none,
            source: FIRST_LOAD_SOURCE.server,
        });
    });
};
