import { beforeEach, describe, expect, it, vi } from 'vitest';

const dealUpdate = vi.fn().mockResolvedValue(true);
const companyUpdate = vi.fn().mockResolvedValue(true);
const leadUpdate = vi.fn().mockResolvedValue(true);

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

import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { checkPresentationData } from '../data/check-presentation';
import type { CheckPresentationValue } from '../type/check-presentation-type';
import { persistCheckPresentation } from './CheckPresentationPersistThunk';
import { submitCheckPresentation } from './AfterPresentationThunk';

/** Поля слепка: код реестра → суффикс bitrixId (префикс добавит findUfKey). */
const fields = (...codes: string[]) =>
    codes.map(code => ({ code, bitrixId: code.toUpperCase(), items: [] }));

const ANSWERS: Record<string, CheckPresentationValue> = {
    op_xvost_desire: 'Хочу — что понравилось: поиск',
    op_5k_competitor: 'Консультант',
    op_pres_interlocutor_post: 'Главный бухгалтер',
    op_pres_company_plan: 'Отправить КП',
};

/** Сводки собираются из пунктов отчёта — ручного поля нет. */
const XVOST_SUMMARY = [
    'ДОЛЖНОСТЬ СОБЕСЕДНИКА: Главный бухгалтер',
    'С КАКОЙ СИСТЕМОЙ РАБОТАЕТ: Консультант',
    'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ: Хочу — что понравилось: поиск',
    'ПЛАНЫ ПО КОМПАНИИ: Отправить КП',
].join('\n');
const FIVE_K_SUMMARY = 'КОНКУРЕНТ: Консультант';

const makeState = (over?: {
    committed?: Record<string, CheckPresentationValue>;
    leadFields?: ReturnType<typeof fields>;
    dealFields?: ReturnType<typeof fields>;
    companyFields?: ReturnType<typeof fields>;
    isSaving?: boolean;
    /** Встройка без привязки к CRM: писать физически некому. */
    noEntities?: boolean;
}): RootState =>
    ({
        app: {
            bitrix: over?.noEntities
                ? { user: { ID: '7' } }
                : {
                      company: { ID: '5' },
                      deal: { ID: '10' },
                      lead: { ID: '1' },
                      user: { ID: '7' },
                  },
        },
        portal: {
            portal: {
                company: {
                    bitrixfields:
                        over?.companyFields ??
                        fields('op_presentation_5k', 'op_presentation_xvost'),
                },
                bitrixDeal: {
                    bitrixfields:
                        over?.dealFields ??
                        fields(
                            'op_xvost_desire',
                            'op_5k_competitor',
                            'op_presentation_xvost',
                            'op_presentation_5k',
                        ),
                },
                lead: {
                    bitrixfields:
                        over?.leadFields ??
                        fields(
                            'op_xvost_desire',
                            'op_5k_competitor',
                            'op_pres_interlocutor_post',
                            'op_pres_company_plan',
                            'op_presentation_xvost',
                            'op_presentation_5k',
                        ),
                },
            },
        },
        afterPresentation: {
            initialized: true,
            isSaving: over?.isSaving ?? false,
            checkPresentation: {
                items: checkPresentationData,
                // submit фиксирует answers в committed — мини-стор этого не
                // исполняет, поэтому снимок задан сразу.
                answers: over?.committed ?? ANSWERS,
                committed: over?.committed ?? ANSWERS,
            },
        },
        relatedCrm: { details: null },
        // Обычный менеджер: режим руководителя на правило «своей сделки»
        // не влияет.
        headMode: {
            status: 'ready',
            enabled: true,
            subordinateIds: [],
            isSuperUser: false,
        },
    }) as unknown as RootState;

/** Мини-стор: thunk'и исполняются, простые экшены копятся. */
const makeStore = (state: RootState) => {
    const actions: Array<{ type: string; payload?: unknown }> = [];
    const dispatch = ((action: unknown) =>
        typeof action === 'function'
            ? (action as (d: unknown, g: () => RootState) => unknown)(
                  dispatch,
                  () => state,
              )
            : actions.push(
                  action as { type: string; payload?: unknown },
              )) as unknown as AppDispatch;
    return { dispatch, actions };
};

const types = (actions: Array<{ type: string }>) => actions.map(a => a.type);

beforeEach(() => {
    dealUpdate.mockClear().mockResolvedValue(true);
    companyUpdate.mockClear().mockResolvedValue(true);
    leadUpdate.mockClear().mockResolvedValue(true);
});

describe('фрейм-запись отчёта о презентации', () => {
    it('пишет в компанию, сделку и лид — кодами реестра и с обеими сводками', async () => {
        const { dispatch } = makeStore(makeState());

        const result = await dispatch(persistCheckPresentation());

        expect(leadUpdate).toHaveBeenCalledWith(1, {
            UF_CRM_OP_XVOST_DESIRE: 'Хочу — что понравилось: поиск',
            UF_CRM_OP_5K_COMPETITOR: 'Консультант',
            UF_CRM_OP_PRES_INTERLOCUTOR_POST: 'Главный бухгалтер',
            UF_CRM_OP_PRES_COMPANY_PLAN: 'Отправить КП',
            UF_CRM_OP_PRESENTATION_XVOST: XVOST_SUMMARY,
            UF_CRM_OP_PRESENTATION_5K: FIVE_K_SUMMARY,
        });
        expect(companyUpdate).toHaveBeenCalledWith(5, {
            UF_CRM_OP_PRESENTATION_5K: FIVE_K_SUMMARY,
            UF_CRM_OP_PRESENTATION_XVOST: XVOST_SUMMARY,
        });
        expect(result).toEqual({
            attempted: 3,
            failed: [],
            isTotalFailure: false,
            nothingWritten: false,
            noTargets: false,
        });
    });

    /*
     * Два новых поля ставятся на порталы отдельно, портал за порталом: до
     * установки пункт молчит, запись остального не падает.
     */
    it('новых полей нет на портале — пункты молчат, остальное пишется', async () => {
        const { dispatch } = makeStore(makeState());

        await dispatch(persistCheckPresentation());

        expect(dealUpdate).toHaveBeenCalledWith(10, {
            UF_CRM_OP_XVOST_DESIRE: 'Хочу — что понравилось: поиск',
            UF_CRM_OP_5K_COMPETITOR: 'Консультант',
            UF_CRM_OP_PRESENTATION_XVOST: XVOST_SUMMARY,
            UF_CRM_OP_PRESENTATION_5K: FIVE_K_SUMMARY,
        });
    });

    it('часть целей отказала — не провал, работа продолжается', async () => {
        leadUpdate.mockRejectedValueOnce(new Error('нет лида'));
        const { dispatch } = makeStore(makeState());

        const result = await dispatch(persistCheckPresentation());

        expect(result.failed).toEqual(['lead:1']);
        expect(result.isTotalFailure).toBe(false);
    });
});

describe('итог записи честен', () => {
    it('все цели отказали — провал', async () => {
        dealUpdate.mockRejectedValue(new Error('403'));
        companyUpdate.mockRejectedValue(new Error('403'));
        leadUpdate.mockRejectedValue(new Error('403'));
        const { dispatch } = makeStore(makeState());

        const result = await dispatch(persistCheckPresentation());

        expect(result.isTotalFailure).toBe(true);
    });

    it('писать оказалось некуда, а ответы есть — свой флаг, НЕ провал', async () => {
        const { dispatch } = makeStore(
            makeState({ leadFields: [], dealFields: [], companyFields: [] }),
        );

        const result = await dispatch(persistCheckPresentation());

        expect(dealUpdate).not.toHaveBeenCalled();
        expect(result).toEqual({
            attempted: 0,
            failed: [],
            isTotalFailure: false,
            nothingWritten: true,
            noTargets: false,
        });
    });

    it('целей нет вовсе — свой флаг, а не «полей нет»', async () => {
        const { dispatch } = makeStore(makeState({ noEntities: true }));

        const result = await dispatch(persistCheckPresentation());

        expect(result).toEqual({
            attempted: 0,
            failed: [],
            isTotalFailure: false,
            nothingWritten: false,
            noTargets: true,
        });
    });
});

describe('submitCheckPresentation — шаг отправки отчёта', () => {
    it('записалось — фиксирует, подтверждает и пускает отправку дальше', async () => {
        const { dispatch, actions } = makeStore(makeState());

        const saved = await dispatch(submitCheckPresentation());

        expect(saved).toBe(true);
        expect(types(actions)).toEqual([
            'afterPresentation/setSaving',
            'afterPresentation/commitAnswers',
            'afterPresentation/setPersistError',
            'afterPresentation/setConfirmed',
            'afterPresentation/setSaving',
        ]);
        expect(actions[2]?.payload).toEqual({ message: null });
    });

    it('портал отказал всем целям — отчёт не отправляется, сообщение под формой', async () => {
        dealUpdate.mockRejectedValue(new Error('403'));
        companyUpdate.mockRejectedValue(new Error('403'));
        leadUpdate.mockRejectedValue(new Error('403'));
        const { dispatch, actions } = makeStore(makeState());

        const saved = await dispatch(submitCheckPresentation());

        expect(saved).toBe(false);
        expect(types(actions)).not.toContain('afterPresentation/setConfirmed');
        expect(actions[2]?.payload).toEqual({
            message:
                'Ответы не сохранились — попробуйте ещё раз. Отчёт не отправлен.',
        });
        // Флаг записи гаснет и при провале — «Отправить» снова доступна.
        expect(actions[actions.length - 1]).toEqual({
            type: 'afterPresentation/setSaving',
            payload: { status: false },
        });
    });

    /*
     * «Писать некуда» обязано ПРОПУСКАТЬ отправку: запереть её значило бы
     * отнять payload `presentation.survey` — единственный оставшийся путь
     * ответов на портал.
     */
    it('писать некуда — предупреждение, но отправка продолжается', async () => {
        const { dispatch, actions } = makeStore(
            makeState({ leadFields: [], dealFields: [], companyFields: [] }),
        );

        const saved = await dispatch(submitCheckPresentation());

        expect(saved).toBe(true);
        expect(actions[2]?.payload).toEqual({
            message:
                'Полей отчёта о презентации нет в карточке клиента — ответы ' +
                'уедут вместе с отчётом.',
        });
    });

    it('целей нет — своё сообщение, отправка продолжается', async () => {
        const { dispatch, actions } = makeStore(
            makeState({ noEntities: true }),
        );

        const saved = await dispatch(submitCheckPresentation());

        expect(saved).toBe(true);
        expect(actions[2]?.payload).toEqual({
            message:
                'Карточка клиента не открыта — ответы уедут вместе с отчётом.',
        });
    });

    it('запись уже идёт (второй клик) — ничего не делает и отправку не ведёт', async () => {
        const { dispatch, actions } = makeStore(makeState({ isSaving: true }));

        const saved = await dispatch(submitCheckPresentation());

        expect(saved).toBe(false);
        expect(actions).toEqual([]);
        expect(leadUpdate).not.toHaveBeenCalled();
    });
});
