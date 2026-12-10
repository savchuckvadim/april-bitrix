import { beforeEach, describe, expect, it, vi } from 'vitest';

const dealUpdate = vi.fn().mockResolvedValue(true);
const companyUpdate = vi.fn().mockResolvedValue(true);
const leadUpdate = vi.fn().mockResolvedValue(true);
const contactUpdate = vi.fn().mockResolvedValue({ result: true });

vi.mock('@workspace/bitrix', () => ({
    Bitrix: {
        getService: () => ({
            deal: { update: dealUpdate },
            company: { update: companyUpdate },
            lead: { update: leadUpdate },
            contact: { update: contactUpdate },
        }),
    },
}));

vi.mock('@/modules/shared/front-error', () => ({
    reportFrontError: vi.fn(),
}));

// Встройка из компании ищет основную сделку в связях клиента — своей
// открытой сделки у клиента в этих тестах нет.
vi.mock('@/modules/entities/RelatedCrm/model/RelatedCrmThunk', () => ({
    ensureRelatedDetails: () => async () => ({ deals: [] }),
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
    /** Портал уже отказал прямой записи в этом отчёте. */
    writeRefused?: boolean;
    /** Встройка без привязки к CRM: писать физически некому. */
    noEntities?: boolean;
    /** Встройка из карточки компании: строк лида и сделки нет. */
    companyOnly?: Record<string, unknown>;
    /** Строка сделки встройки (по умолчанию — без ответов анкеты). */
    deal?: Record<string, unknown>;
    /** Контакт «С кем говорили». */
    contact?: Record<string, unknown>;
}): RootState =>
    ({
        app: {
            bitrix: over?.noEntities
                ? { user: { ID: '7' } }
                : over?.companyOnly
                  ? { company: over.companyOnly, user: { ID: '7' } }
                  : {
                        company: { ID: '5' },
                        deal: over?.deal ?? { ID: '10' },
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
            writeRefused: over?.writeRefused ?? false,
            checkPresentation: {
                items: checkPresentationData,
                // submit фиксирует answers в committed — мини-стор этого не
                // исполняет, поэтому снимок задан сразу.
                answers: over?.committed ?? ANSWERS,
                committed: over?.committed ?? ANSWERS,
            },
        },
        // Конкуренты и сроки — только из карточки (правок в форме нет).
        purchaseSignals: { valueByCode: {}, concurentCodes: null },
        contact: {
            current: { report: over?.contact ?? null },
            contacts: over?.contact ? [over.contact] : [],
        },
        // Лида задачи нет: лид — только встройки.
        eventLead: { lead: null },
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
    contactUpdate.mockClear().mockResolvedValue({ result: true });
});

describe('фрейм-запись отчёта о презентации', () => {
    it('пишет в компанию, сделку и лид — кодами реестра и с обеими сводками', async () => {
        // Встройка в сделку: на ней уже лежит прежний блок «5К» — сводка
        // «Пять К» собирается поверх него, а не из одного «Конкурента».
        const { dispatch } = makeStore(
            makeState({
                deal: { ID: '10', UF_CRM_OP_5K_CLIENT: 'Нормативка' },
                dealFields: fields(
                    'op_xvost_desire',
                    'op_5k_client',
                    'op_5k_competitor',
                    'op_presentation_xvost',
                    'op_presentation_5k',
                ),
            }),
        );
        const fiveK = 'КЛИЕНТ: Нормативка\nКОНКУРЕНТ: Консультант';

        const result = await dispatch(persistCheckPresentation());

        expect(leadUpdate).toHaveBeenCalledWith(1, {
            UF_CRM_OP_XVOST_DESIRE: 'Хочу — что понравилось: поиск',
            UF_CRM_OP_5K_COMPETITOR: 'Консультант',
            UF_CRM_OP_PRES_INTERLOCUTOR_POST: 'Главный бухгалтер',
            UF_CRM_OP_PRES_COMPANY_PLAN: 'Отправить КП',
            UF_CRM_OP_PRESENTATION_XVOST: XVOST_SUMMARY,
            UF_CRM_OP_PRESENTATION_5K: fiveK,
        });
        expect(companyUpdate).toHaveBeenCalledWith(5, {
            UF_CRM_OP_PRESENTATION_5K: fiveK,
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

/*
 * Встройка из карточки компании: строк лида и сделки нет. На компании
 * только сводки — и присланная фреймом сводка у бэка побеждает, поэтому
 * затирать её сводкой из одних новых ответов нельзя.
 */
describe('фрейм-запись из карточки компании', () => {
    it('сводки компании дополняются блоками отчёта, прежнее не теряется', async () => {
        const { dispatch } = makeStore(
            makeState({
                companyOnly: {
                    ID: '5',
                    UF_CRM_OP_PRESENTATION_5K:
                        'КЛИЕНТ: Нормативка\nКОНКУРЕНТ: Гарант',
                    UF_CRM_OP_PRESENTATION_XVOST:
                        'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ: Понравилось\n' +
                        'КОМПЛЕКТ И ЦЕНА: Проф',
                },
            }),
        );

        await dispatch(persistCheckPresentation());

        expect(companyUpdate).toHaveBeenCalledWith(5, {
            UF_CRM_OP_PRESENTATION_5K:
                'КЛИЕНТ: Нормативка\nКОНКУРЕНТ: Консультант',
            UF_CRM_OP_PRESENTATION_XVOST: [
                'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ: Хочу — что понравилось: поиск',
                'КОМПЛЕКТ И ЦЕНА: Проф',
                'ДОЛЖНОСТЬ СОБЕСЕДНИКА: Главный бухгалтер',
                'С КАКОЙ СИСТЕМОЙ РАБОТАЕТ: Консультант',
                'ПЛАНЫ ПО КОМПАНИИ: Отправить КП',
            ].join('\n'),
        });
    });

    it('сводок на компании нет — фрейм их не пишет: соберёт сервер', async () => {
        const { dispatch } = makeStore(makeState({ companyOnly: { ID: '5' } }));

        const result = await dispatch(persistCheckPresentation());

        // Детальных полей на компании нет, сводки собирать не над чем.
        expect(companyUpdate).not.toHaveBeenCalled();
        expect(result.nothingWritten).toBe(true);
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
        // В снимок — собранная строка «С какой системой работает» (полей
        // конкурентов в слепке нет — только ввод «Сколько платят»).
        expect(actions[1]?.payload).toEqual({
            overrides: { op_5k_competitor: 'платят: Консультант' },
        });
    });

    it('должность из отчёта — в контакт с пустой должностью, отправку не держит', async () => {
        const { dispatch } = makeStore(
            makeState({ contact: { ID: '5', NAME: 'Иван', POST: '' } }),
        );

        const saved = await dispatch(submitCheckPresentation());
        await vi.waitFor(() => expect(contactUpdate).toHaveBeenCalled());

        expect(saved).toBe(true);
        expect(contactUpdate).toHaveBeenCalledWith(5, {
            POST: 'Главный бухгалтер',
        });
    });

    it('у контакта должность есть — не перетираем', async () => {
        const { dispatch } = makeStore(
            makeState({ contact: { ID: '5', NAME: 'Иван', POST: 'Директор' } }),
        );

        await dispatch(submitCheckPresentation());

        expect(contactUpdate).not.toHaveBeenCalled();
    });

    it('сбой записи в контакт отправку не ломает', async () => {
        contactUpdate.mockRejectedValue(new Error('403'));
        const { dispatch } = makeStore(
            makeState({ contact: { ID: '5', NAME: 'Иван', POST: '' } }),
        );

        const saved = await dispatch(submitCheckPresentation());
        await vi.waitFor(() => expect(contactUpdate).toHaveBeenCalled());

        expect(saved).toBe(true);
    });

    it('портал отказал всем целям — в первый раз отчёт ждёт, под формой — что делать', async () => {
        dealUpdate.mockRejectedValue(new Error('403'));
        companyUpdate.mockRejectedValue(new Error('403'));
        leadUpdate.mockRejectedValue(new Error('403'));
        const { dispatch, actions } = makeStore(makeState());

        const saved = await dispatch(submitCheckPresentation());

        expect(saved).toBe(false);
        expect(types(actions)).not.toContain('afterPresentation/setConfirmed');
        expect(actions).toContainEqual({
            type: 'afterPresentation/setWriteRefused',
            payload: { status: true },
        });
        expect(actions).toContainEqual({
            type: 'afterPresentation/setPersistError',
            payload: {
                message:
                    'Ответы не записались в карточку клиента, отчёт пока не ' +
                    'отправлен. Нажмите «Отправить» ещё раз — отчёт уйдёт, а ' +
                    'ответы запишет сервер вместе с ним.',
            },
        });
        // Флаг записи гаснет и при провале — «Отправить» снова доступна.
        expect(actions[actions.length - 1]).toEqual({
            type: 'afterPresentation/setSaving',
            payload: { status: false },
        });
    });

    /*
     * Отказ портала (нет прав на компанию, своей сделки нет) повтор не
     * лечит: второе «Отправить» уводит отчёт, ответы — payload'ом. Сеть
     * повтор как раз лечит — поэтому запись пробуется и во второй раз.
     */
    it('отказал снова — отчёт уходит, ответы запишет сервер', async () => {
        dealUpdate.mockRejectedValue(new Error('403'));
        companyUpdate.mockRejectedValue(new Error('403'));
        leadUpdate.mockRejectedValue(new Error('403'));
        const { dispatch, actions } = makeStore(
            makeState({ writeRefused: true }),
        );

        const saved = await dispatch(submitCheckPresentation());

        expect(saved).toBe(true);
        expect(dealUpdate).toHaveBeenCalled();
        expect(actions).toContainEqual({
            type: 'afterPresentation/setConfirmed',
            payload: { status: true },
        });
        expect(actions).toContainEqual({
            type: 'afterPresentation/setPersistError',
            payload: {
                message:
                    'Ответы не записались в карточку из приложения — их ' +
                    'запишет сервер вместе с отчётом.',
            },
        });
    });

    it('во второй раз записалось (сеть ожила) — обычный успех', async () => {
        const { dispatch, actions } = makeStore(
            makeState({ writeRefused: true }),
        );

        const saved = await dispatch(submitCheckPresentation());

        expect(saved).toBe(true);
        expect(actions).toContainEqual({
            type: 'afterPresentation/setPersistError',
            payload: { message: null },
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

    /*
     * Запись идёт секунды; менеджер ушёл с формы и открыл другое событие
     * (сессия отчёта сменилась). Ни подтверждение, ни сообщение о записи,
     * ни отметка отказа в форму другого события не встают, его флаг записи
     * не гасится, отправка не продолжается.
     */
    it('пока писали, открыли другое событие — итог записи в его форму не встаёт', async () => {
        const state = makeState();
        const report = (
            state as unknown as { afterPresentation: { eventKey: string } }
        ).afterPresentation;
        report.eventKey = '42:5::';
        dealUpdate.mockImplementation(async () => {
            report.eventKey = '77:9::';
            throw new Error('403');
        });
        companyUpdate.mockRejectedValue(new Error('403'));
        leadUpdate.mockRejectedValue(new Error('403'));
        const { dispatch, actions } = makeStore(state);

        const saved = await dispatch(submitCheckPresentation());

        expect(saved).toBe(false);
        expect(types(actions)).toEqual([
            'afterPresentation/setSaving',
            'afterPresentation/commitAnswers',
        ]);
    });

    it('запись уже идёт (второй клик) — ничего не делает и отправку не ведёт', async () => {
        const { dispatch, actions } = makeStore(makeState({ isSaving: true }));

        const saved = await dispatch(submitCheckPresentation());

        expect(saved).toBe(false);
        expect(actions).toEqual([]);
        expect(leadUpdate).not.toHaveBeenCalled();
    });
});
