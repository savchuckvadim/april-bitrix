import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnknownAction } from '@reduxjs/toolkit';

/**
 * Цепочка send() с отчётом о презентации на экране: незаполненные пункты
 * открывают окно «Осталось заполнить», отказ портала прямой записи держит
 * отчёт только один раз — дальше отчёт уходит, ответы едут payload'ом.
 */

const { validation, preflight, dealUpdate, companyUpdate, leadUpdate } =
    vi.hoisted(() => ({
        validation: { current: null as unknown },
        preflight: { current: null as unknown },
        dealUpdate: vi.fn(),
        companyUpdate: vi.fn(),
        leadUpdate: vi.fn(),
    }));

vi.mock('@workspace/bitrix', () => ({
    Bitrix: {
        getService: () => ({
            deal: { update: dealUpdate },
            company: { update: companyUpdate },
            lead: { update: leadUpdate },
        }),
    },
}));

vi.mock('@/modules/shared/front-error', () => ({
    reportFrontError: vi.fn(),
}));

// Каталог анкет к шагу отчёта отношения не имеет — ждать его нечего.
vi.mock('../lib/questionnaire-gate', () => ({
    awaitQuestionnaireCatalog: async () => undefined,
    getChecklistGateError: () => null,
}));

// Итог валидации и окна предпроверки задаёт тест.
vi.mock('../lib/send-validation', () => ({
    validateSend: () => validation.current,
    getPlannedFinishText: () => '',
}));
vi.mock('../lib/send-preflight', () => ({
    getSendPreflight: () => preflight.current,
}));

// Следующий шаг после отчёта — окно связи с заявкой: дошли до него —
// значит, шаг отчёта отпустил отправку.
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
import { afterPresentationReducer } from '@/modules/features/AfterPresentation/model/AfterPresentationSlice';
import { eventItemActions } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { EV_ERROR_CODE } from '../types/event-types';
import { emptyErrors } from './EventSlice';
import { send } from './SendThunk';

const FILLED = {
    op_xvost_desire: 'Хочу — что понравилось: поиск',
    op_xvost_offered: 'Проф, 15 000',
    op_xvost_price_reaction: 'Дорого',
    op_xvost_decision_process: 'Решает директор',
    op_xvost_decision_way: 'Созвон в пятницу',
};

/** Стор, в котором слайс отчёта настоящий, остальное — неизменный срез. */
const makeStore = () => {
    const actions: UnknownAction[] = [];
    let afterPresentation = afterPresentationReducer(undefined, {
        type: 'test/init',
    });
    afterPresentation = {
        ...afterPresentation,
        initialized: true,
        checkPresentation: {
            ...afterPresentation.checkPresentation,
            items: checkPresentationData,
            answers: FILLED,
        },
    };
    const base = {
        app: {
            config: { withCheckPresentation: true },
            bitrix: {
                company: { ID: '5' },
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
        eventPresentation: {
            isPresentationDone: true,
            isUnplannedPresentation: false,
        },
        eventItemMenu: { type: 'result', isActive: true },
        eventTask: { current: null },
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
    return { dispatch, getState, actions };
};

const ready = () => {
    validation.current = {
        result: { isError: false, errors: { ...emptyErrors } },
        isColorRequiredError: false,
    };
    preflight.current = { items: [], isReady: true };
};

beforeEach(() => {
    dealUpdate.mockReset().mockResolvedValue(true);
    companyUpdate.mockReset().mockResolvedValue(true);
    leadUpdate.mockReset().mockResolvedValue(true);
});

describe('send() × отчёт о презентации', () => {
    it('обязательные пункты пусты — окно «Осталось заполнить», запись не начинается', async () => {
        validation.current = {
            result: {
                isError: true,
                errors: {
                    ...emptyErrors,
                    [EV_ERROR_CODE.PRESENTATION_REPORT]:
                        'Заполните обязательные пункты отчёта о презентации',
                },
            },
            isColorRequiredError: false,
        };
        preflight.current = {
            items: [{ kind: 'presentationReport', label: 'Отчёт о презентации' }],
            isReady: false,
        };
        const { dispatch, actions } = makeStore();

        await dispatch(send());

        expect(actions).toContainEqual({
            type: 'afterPresentation/setShowMissing',
            payload: { status: true },
        });
        expect(actions).toContainEqual(
            eventItemActions.setPreflightOpen({ isOpen: true }),
        );
        expect(dealUpdate).not.toHaveBeenCalled();
        expect(actions.map(a => a.type)).not.toContain('test/leadLinkOpened');
    });

    it('всё заполнено, карточка приняла — отправка идёт дальше', async () => {
        ready();
        const { dispatch, actions } = makeStore();

        await dispatch(send());

        expect(dealUpdate).toHaveBeenCalledWith(10, {
            UF_CRM_OP_XVOST_OFFERED: 'Проф, 15 000',
        });
        expect(actions.map(a => a.type)).toContain('test/leadLinkOpened');
    });

    it('портал отказал: первый раз — сообщение, второй — отчёт уходит', async () => {
        ready();
        dealUpdate.mockRejectedValue(new Error('403'));
        const { dispatch, getState, actions } = makeStore();

        await dispatch(send());

        expect(actions.map(a => a.type)).not.toContain('test/leadLinkOpened');
        expect(getState().afterPresentation.writeRefused).toBe(true);
        expect(getState().afterPresentation.persistError).toContain(
            'Нажмите «Отправить» ещё раз',
        );

        await dispatch(send());

        expect(actions.map(a => a.type)).toContain('test/leadLinkOpened');
        expect(getState().afterPresentation.isConfirmed).toBe(true);
    });
});
