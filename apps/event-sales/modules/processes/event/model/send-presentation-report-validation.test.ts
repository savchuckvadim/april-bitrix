import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnknownAction } from '@reduxjs/toolkit';

/**
 * Отправка с отчётом о презентации на настоящих проверке и шаге записи:
 * второе «Отправить» после отказа прямой записи идёт через НАСТОЯЩУЮ
 * проверку (послабление касается только записи в карточку), а уход с
 * формы во время записи останавливает отправку.
 */

const { dealUpdate } = vi.hoisted(() => ({ dealUpdate: vi.fn() }));

vi.mock('@workspace/bitrix', () => ({
    Bitrix: {
        getService: () => ({
            deal: { update: dealUpdate },
            company: { update: vi.fn() },
            lead: { update: vi.fn() },
        }),
    },
}));

vi.mock('@/modules/shared/front-error', () => ({
    reportFrontError: vi.fn(),
}));

// Каталог анкет к отчёту о презентации отношения не имеет: ждать его
// нечего, анкет звонка нет. Остальная проверка отправки — настоящая.
vi.mock('../lib/questionnaire-gate', () => ({
    awaitQuestionnaireCatalog: async () => undefined,
    getChecklistGateError: () => null,
}));

// Следующий шаг после отчёта — окно связи с заявкой: дошли до него —
// значит, проверка и шаг отчёта отпустили отправку.
vi.mock(
    '@/modules/features/PresentationLeadLink/lib/presentation-lead-link.selectors',
    () => ({ selectNeedPresentationLeadLink: () => true }),
);
vi.mock(
    '@/modules/features/PresentationLeadLink/model/PresentationLeadLinkThunk',
    () => ({ openPresentationLeadLink: () => ({ type: 'test/leadLinkOpened' }) }),
);

import type {
    AppDispatch,
    AppGetState,
    RootState,
} from '@/modules/app/model/store';
import { checkPresentationData } from '@/modules/features/AfterPresentation/data/check-presentation';
import {
    afterPresentationActions,
    afterPresentationReducer,
    type AfterPresentationState,
} from '@/modules/features/AfterPresentation/model/AfterPresentationSlice';
import { eventItemActions } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { send } from './SendThunk';

const FILLED = {
    op_xvost_desire: 'Хочу — что понравилось: поиск',
    op_xvost_offered: 'Проф, 15 000',
    op_xvost_price_reaction: 'Дорого',
    op_xvost_decision_process: 'Решает директор',
    op_xvost_decision_way: 'Созвон в пятницу',
};

/** Стор: слайс отчёта настоящий, остальное — срез для проверки отправки. */
const makeStore = () => {
    const actions: UnknownAction[] = [];
    const initial = afterPresentationReducer(undefined, { type: 'test/init' });
    let afterPresentation: AfterPresentationState = {
        ...initial,
        initialized: true,
        checkPresentation: {
            ...initial.checkPresentation,
            items: checkPresentationData,
            answers: FILLED,
        },
    };
    const base = {
        // Комментарий пуст: при отчёте о презентации он необязателен.
        eventReport: {
            report: { comment: '', workStatus: { current: { code: 'inJob' } } },
        },
        eventPlan: {
            isActive: false,
            name: '',
            date: null,
            type: { items: [], current: null },
        },
        eventItemMenu: { type: 'result', isActive: true },
        eventPresentation: {
            isPresentationDone: true,
            isUnplannedPresentation: false,
        },
        eventPostFail: { postFailDate: null },
        leadRequest: { finalSync: { notCaTypeCode: null } },
        company: { color: { isChanged: false } },
        eventTask: { current: null },
        leadMarks: { status: 'ready', byId: {} },
        app: {
            config: {
                withCheckPresentation: true,
                withPostFail: false,
                withColorRequired: false,
            },
            bitrix: {
                company: null,
                deal: { ID: '10' },
                lead: null,
                user: { ID: '7' },
            },
        },
        portal: {
            portal: {
                company: { bitrixfields: [] },
                bitrixDeal: {
                    bitrixfields: [
                        {
                            code: 'op_xvost_offered',
                            bitrixId: 'OP_XVOST_OFFERED',
                            items: [],
                        },
                    ],
                },
                lead: { bitrixfields: [] },
            },
        },
        // Слайсы настоящего стора, которые читает отправка отчёта: правки
        // «Конкурентов» и контакт «С кем говорили» (дописки снимка).
        purchaseSignals: { valueByCode: {}, concurentCodes: null },
        contact: { current: { report: null }, contacts: [] },
        eventLead: { lead: null },
        relatedCrm: { details: null },
        headMode: {
            status: 'ready',
            enabled: true,
            subordinateIds: [],
            isSuperUser: false,
        },
    };
    const getState = (() =>
        ({ ...base, afterPresentation }) as unknown as RootState) as AppGetState;
    const dispatch = ((action: unknown) => {
        if (typeof action === 'function') {
            return (action as (d: AppDispatch, g: AppGetState) => unknown)(
                dispatch,
                getState,
            );
        }
        const typed = action as UnknownAction;
        actions.push(typed);
        if (typed.type.startsWith('afterPresentation/')) {
            afterPresentation = afterPresentationReducer(
                afterPresentation,
                typed,
            );
        }
        return action;
    }) as AppDispatch;
    return { dispatch, getState, actions, base };
};

beforeEach(() => {
    dealUpdate.mockReset().mockRejectedValue(new Error('403'));
});

describe('send() после отказа записи — проверка отправки настоящая', () => {
    it('стёрли обязательный пункт — второе «Отправить» останавливает проверка', async () => {
        const { dispatch, actions } = makeStore();
        const types = () => actions.map(action => action.type);

        // 1. Всё заполнено, портал отказал — отчёт ждёт.
        await dispatch(send());
        expect(dealUpdate).toHaveBeenCalledTimes(1);
        expect(types()).not.toContain('test/leadLinkOpened');

        // 2. Менеджер стёр обязательный пункт и жмёт ещё раз: проверка
        // отправки стоит, как и без отказа, — до записи дело не доходит.
        dispatch(
            afterPresentationActions.setAnswer({
                id: 'op_xvost_decision_way',
                value: '',
            }),
        );
        await dispatch(send());
        expect(actions).toContainEqual(
            eventItemActions.setPreflightOpen({ isOpen: true }),
        );
        expect(dealUpdate).toHaveBeenCalledTimes(1);
        expect(types()).not.toContain('test/leadLinkOpened');

        // 3. Заполнил — отчёт уходит, хоть портал и отказал снова.
        dispatch(
            afterPresentationActions.setAnswer({
                id: 'op_xvost_decision_way',
                value: 'Созвон в пятницу',
            }),
        );
        await dispatch(send());
        expect(dealUpdate).toHaveBeenCalledTimes(2);
        expect(types()).toContain('test/leadLinkOpened');
    });
});

/*
 * Запись ответов в карточку идёт секунды, а строка дела в шапке и «назад»
 * браузера в это время не заблокированы. Ушёл — отправка не должна
 * собирать payload из уже чужого стейта (без задачи и без презентации).
 */
describe('send(): ушли с формы, пока ответы пишутся в карточку', () => {
    it('форма закрылась — отчёт дальше не идёт, кнопка не зависает', async () => {
        const { dispatch, getState, actions, base } = makeStore();
        dealUpdate.mockReset().mockImplementation(async () => {
            // Менеджер ушёл к списку: форма дела закрылась.
            base.eventItemMenu.isActive = false;
        });

        await dispatch(send());

        expect(dealUpdate).toHaveBeenCalledTimes(1);
        expect(actions.map(action => action.type)).not.toContain(
            'test/leadLinkOpened',
        );
        const report = getState().afterPresentation;
        expect(report.isSaving).toBe(false);
        // Ответы уже в карточке: вернулся в то же дело — «Отправить»
        // продолжит без повторной записи.
        expect(report.isConfirmed).toBe(true);
        expect(report.checkPresentation.answers).toEqual(FILLED);
    });

    it('форма та же — отправка продолжается', async () => {
        const { dispatch, actions } = makeStore();
        dealUpdate.mockReset().mockResolvedValue(true);

        await dispatch(send());

        expect(actions.map(action => action.type)).toContain(
            'test/leadLinkOpened',
        );
    });
});
