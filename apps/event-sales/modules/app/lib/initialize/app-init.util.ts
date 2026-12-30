import { Bitrix } from '@workspace/bitrix';
import { BXTask, BXUser, Placement } from '@workspace/bx';
import { portalAPI } from '@workspace/pbx';
import {
    TESTING_DOMAIN,
    TESTING_PLACEMENT,
    TESTING_USER,
} from '../../consts/app-global';
import { appActions } from '../../model/slice/AppSlice';
import { APP_DISPLAY_MODE } from '../../types/app/app-type';
import type { AppDispatch, AppGetState } from '../../model/store';
import {
    getDisplayMode,
    getEntitiesFromPlacement,
} from '../utills/placement-util';
import { initAppEntities, initAppTask } from '../utills/app-setup-util';
import {
    getDepartment,
    setDepartmentMode,
} from '@/modules/features/Departament/model/DepartmentThunk';
import { fetchAppConfig } from '../../model/thunk/AppConfigThunk';
// Прямой путь: барель режима руководителя тянет UI.
import { fetchHeadPerimeter } from '@/modules/features/HeadMode/model/HeadModeThunk';
// Прямой путь: барель каталога анкет тянет транспорт и данные.
import { ensureQuestionnaireCatalog } from '@/modules/entities/Questionnaire/model/QuestionnaireCatalogThunk';
// Прямой путь: барель каталога бейджиков тянет транспорт.
import { ensureBadgeCatalog } from '@/modules/entities/BadgeCatalog/model/BadgeCatalogThunk';
import { connectBitrixServerMode } from '@/modules/shared/bitrix-server-mode';
// Прямой путь: барель «работать как» тянет UI.
import { resolveBootUser } from '@/modules/features/Impersonation/lib/impersonation.util';
import {
    NO_FRAME_USER_ERROR,
    NOT_IN_BITRIX_ERROR,
} from '../../consts/init-errors';
import { markBootPhase } from '../diagnostics/boot-phases';
import {
    armBootMetricsWatchdog,
    cancelBootMetrics,
} from '../diagnostics/boot-metrics';

/**
 * Boot-последовательность приложения (паттерн: тонкий thunk +
 * этот util). `Bitrix.start` прозрачно работает в обоих режимах:
 * во фрейме Bitrix берёт реальные domain/user/placement, локально (без
 * клиентского Bitrix в браузере) — падает на переданные TESTING_*.
 * Режим виден по `inFrame` из `getInitializedData()`. Рабочая сборка вне
 * фрейма не запускается: тестовые портал и сделка — только для разработки.
 *
 * Побочные реакции на загруженные данные (портал → компания и т.п.)
 * живут в listeners (model/listeners), а не во вложенных thunk'ах.
 */
export const appInit = async (dispatch: AppDispatch, getState: AppGetState) => {
    markBootPhase('init-start');
    // Сторож замера — ПЕРВЫМ делом, до единого `await`. Штатный отчёт висит
    // на терминальном действии инициализации, но встать насмерть бут умеет
    // прямо здесь: `Bitrix.start` или резолв сущностей ниже могут не
    // вернуться никогда, и тогда ни одного действия не диспатчится. Именно
    // такие буты («у менеджера ничего не грузится») раньше не отправляли
    // вообще ничего — мерились одни выжившие. Домен читается лениво: сейчас
    // он ещё неизвестен, а к моменту срабатывания обычно уже в сторе.
    armBootMetricsWatchdog(() => getState().app.domain);
    const bitrix = await Bitrix.start(TESTING_DOMAIN, TESTING_USER, {
        // Во фрейме запасного пользователя не подставляем (см. NO_FRAME_USER_ERROR).
        strictUser: true,
    });
    markBootPhase('bitrix-started');
    // fitWindow здесь НЕ зовём: на старте ещё нечего мерить, а во встройке
    // таймлайна он вообще запрещён. Подгонкой занимается useFitWindow —
    // после отрисовки и только для вкладок карточки (см. shouldFitWindow).

    const {
        domain: authDomain,
        user: authUser,
        inFrame,
    } = bitrix.api.getInitializedData();
    // Рабочая сборка живёт только внутри Битрикса: тестовые портал и сделка
    // нужны разработке. Открыли прямой ссылкой — экран с подсказкой.
    if (!inFrame && process.env.NODE_ENV === 'production') {
        cancelBootMetrics();
        dispatch(
            appActions.setInitializedError({ errorMessage: NOT_IN_BITRIX_ERROR }),
        );
        return;
    }
    // Во фрейме без пользователя или домена тестовые константы не нужны: иначе
    // приложение работало бы от имени тестового сотрудника. Они — только для
    // dev вне фрейма.
    if (inFrame && (!authUser || !authDomain)) {
        dispatch(
            appActions.setInitializedError({ errorMessage: NO_FRAME_USER_ERROR }),
        );
        return;
    }

    const domain = authDomain || TESTING_DOMAIN;
    const realUser = (authUser ?? TESTING_USER) as unknown as BXUser;
    // «Работать как»: дальше весь бут идёт под сотрудником — отдел, дела,
    // подчинённые, конфиг. Владелец фрейма остаётся только в серверном
    // режиме Битрикса: запросы к порталу идут с его ключом.
    const user = resolveBootUser(realUser, getState().impersonation);
    const placement = (bitrix.api.getPlacement() ??
        TESTING_PLACEMENT) as Placement;

    if (!inFrame) {
        console.info(`app-init: вне фрейма Bitrix — dev-режим (${domain})`);
    } else {
        // До первого запроса к Битриксу: отказ по правам уже при резолве
        // сущностей ниже должен уйти на сервер, а не уронить старт.
        connectBitrixServerMode(bitrix.api, {
            domain,
            userId: String(realUser?.ID ?? ''),
        });
    }

    // РАННИЙ СТАРТ НЕЗАВИСИМЫХ ЦЕПОЧЕК. Порталу, настройкам, каталогу анкет
    // и отделу нужен только домен — он известен сразу после Bitrix.start,
    // и ждать резолва сущностей (1–3 последовательных запроса к Bitrix ниже)
    // этим запросам незачем: раньше они стартовали листенером на setAppData
    // и удлиняли путь до списка дел на те же раунды.
    //
    // setDomain — строго ПЕРЕД ними: он пересобирает доменный конфиг (эта
    // обязанность переехала сюда из setAppData), и патч портальных настроек
    // обязан лечь поверх него, а не быть стёртым им. Дублей на ⟳ нет:
    // единственная точка диспатча цепочек — этот файл, а ходить ли в сеть,
    // решают сами цепочки (swr-кэш у портала и настроек, сверка версии у
    // каталога анкет — см. ensureQuestionnaireCatalog).
    dispatch(appActions.setDomain({ domain, user }));
    // Режим отдела — строго ПОСЛЕ setDomain: восстановление сохранённого
    // «ТМЦ» смотрит на withDepartmentModeToggle из конфига, а до setDomain
    // там дефолт (false) — и режим на каждом старте сбрасывался в ОП.
    dispatch(setDepartmentMode(user, domain));
    dispatch(fetchAppConfig(domain));
    dispatch(ensureQuestionnaireCatalog(domain));
    // Бейджики — та же дисциплина: сверка хэша, лишнего запроса на ⟳ нет.
    dispatch(ensureBadgeCatalog(domain));
    // Слепок портала: кэш-первым, обновление тихо в фоне (см. PortalService).
    // Не ждём намеренно — со второго запуска слепок приходит из браузерного
    // кэша почти сразу, а первый запуск не должен упираться в сеть: гвард
    // чужой задачи и инициализация компании висят листенерами на setPortal
    // (оба дожидаются резолва сущностей сами).
    dispatch(portalAPI.endpoints.fetchPortal.initiate({ domain }));
    dispatch(getDepartment(domain, user));
    // Подчинённые руководителя: список дел ждёт их перед первым запросом
    // (waitForHeadPerimeter), поэтому старт — здесь, вместе с отделом.
    dispatch(fetchHeadPerimeter(domain, Number(user?.ID) || 0));

    // Resolve the CRM entities for the current placement via @workspace/bitrix services.
    const entities = await getEntitiesFromPlacement(placement, domain);
    markBootPhase('entities-resolved');
    const display = getDisplayMode(placement);

    // Сделка без компании и чистый лид — легальные контексты. Падаем только
    // когда не нашлось вообще ни одной сущности-владельца.
    if (
        !entities.currentCompany &&
        !entities.currentLead &&
        !entities.currentDeal
    ) {
        // Встройка задачи с битыми привязками (сделку/компанию удалили) —
        // не техническая ошибка, а честная заглушка: работать не с чем.
        if (display === APP_DISPLAY_MODE.TASK && entities.currentTask) {
            dispatch(appActions.setGuard('noTaskEntity'));
            markBootPhase('splash-off');
            dispatch(appActions.setInitializedSuccess({}));
            return;
        }
        dispatch(
            appActions.setInitializedError({
                errorMessage:
                    'Не найдена сущность контекста (компания/сделка/лид)',
            }),
        );
        return;
    }

    initAppEntities(dispatch, entities, domain, user, placement, display);

    const userId = Number(user?.ID) || 0;
    const companyId = Number(entities.currentCompany?.ID || 0);
    const leadId = Number(entities.currentLead?.ID || 0);
    const dealId = Number(entities.currentDeal?.ID || 0);
    const from = entities.from;

    initAppTask(
        dispatch,
        entities.currentTask as unknown as BXTask | null,
        domain,
        userId,
        companyId,
        leadId,
        dealId,
        from,
    );

    // Портал, настройки, каталог анкет и отдел уже в пути — их старт
    // поднят выше, к моменту, когда стал известен домен.
    markBootPhase('splash-off');
    dispatch(appActions.setInitializedSuccess({}));
};
