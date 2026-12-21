import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { checkPresentationData } from '@/modules/features/AfterPresentation/data/check-presentation';
import { validateSend } from './send-validation';
import { getSendPreflight } from './send-preflight';
import { EV_ERROR_CODE } from '../types/event-types';

/** Поле «Тип Клиента» компании в слепке портала. */
const CLIENT_TYPE_FIELD = {
    code: 'op_client_type',
    bitrixId: 'OP_CLIENT_TYPE',
    items: [
        { code: 'state', bitrixId: 5695, name: 'Бюджетники' },
        { code: 'commerc', bitrixId: 5697, name: 'Коммерческие' },
    ],
};
const CLIENT_TYPE_UF = 'UF_CRM_OP_CLIENT_TYPE';

/**
 * Минимальный срез стейта для validateSend. Дефолт: отчёт «в работе»
 * с комментарием, план активен и пуст — то есть валидация должна
 * требовать тип и название плана.
 */
const makeState = (over?: {
    isPlanActive?: boolean;
    planName?: string;
    planType?: { id: number; code: string; name: string } | null;
    planDate?: string | null;
    comment?: string;
    workStatus?: string;
    notCaTypeCode?: string | null;
    withPostFail?: boolean;
    /** Сущности встройки; по умолчанию — никаких (компании нет). */
    bitrix?: { company?: unknown; deal?: unknown; lead?: unknown };
    /** Чек-лист презентации применим (портал, опросник, презентация, итог). */
    withCheckPresentation?: boolean;
    checklistConfirmed?: boolean;
    /** Подтверждённые ответы чек-листа — источник текста комментария. */
    checklistAnswers?: Record<string, string>;
    /**
     * Форма отчёта о презентации настоящего состава (восемь пунктов +
     * дата) с этими ответами в рабочей копии.
     */
    reportAnswers?: Record<string, string>;
    /** Портал требует обновлять прогноз по компании. */
    withColorRequired?: boolean;
    /** Портал требует тип клиента (requireClientType). */
    requireClientType?: boolean;
    /** Поле «Тип Клиента» есть у компании на портале (по умолчанию — да). */
    withClientTypeField?: boolean;
    /** Недозвон: меню результата «нет результата». */
    isNoResult?: boolean;
    /**
     * Презентация проведена при результативном итоге — независимо от
     * того, включена ли форма отчёта настройкой портала.
     */
    presentationDone?: boolean;
}): RootState =>
    ({
        eventReport: {
            report: {
                comment: over?.comment ?? 'поговорили',
                workStatus: {
                    current: { code: over?.workStatus ?? 'inJob' },
                },
            },
        },
        eventPlan: {
            isActive: over?.isPlanActive ?? true,
            name: over?.planName ?? '',
            date:
                over?.planDate === undefined
                    ? '2026-08-26 15:00'
                    : over.planDate,
            type: { items: [], current: over?.planType ?? null },
        },
        eventItemMenu: {
            type: over?.isNoResult
                ? 'noresult'
                : over?.withCheckPresentation || over?.presentationDone
                  ? 'result'
                  : 'CURRENT',
        },
        eventPresentation: {
            isPresentationDone:
                !!over?.withCheckPresentation || !!over?.presentationDone,
            isUnplannedPresentation: false,
        },
        afterPresentation: {
            initialized:
                !!over?.withCheckPresentation || !!over?.presentationDone,
            isConfirmed: !!over?.checklistConfirmed,
            checkPresentation: over?.reportAnswers
                ? {
                      items: checkPresentationData,
                      answers: over.reportAnswers,
                      committed: {},
                  }
                : {
                      items: Object.keys(over?.checklistAnswers ?? {}).map(
                          id => ({
                              id,
                              title: id,
                              code: id,
                              type: 'string',
                          }),
                      ),
                      answers: over?.checklistAnswers ?? {},
                      committed: over?.checklistAnswers ?? {},
                  },
        },
        eventPostFail: { postFailDate: null },
        leadRequest: {
            finalSync: { notCaTypeCode: over?.notCaTypeCode ?? null },
        },
        company: { color: { isChanged: false } },
        portal: {
            portal: {
                company: {
                    bitrixfields:
                        over?.withClientTypeField === false
                            ? []
                            : [CLIENT_TYPE_FIELD],
                },
                bitrixDeal: { bitrixfields: [] },
            },
        },
        clientType: { saved: null },
        // Анкет в каталоге нет — этот тест проверяет остальные правила
        // валидации (состав анкет проверяется в тестах движка).
        questionnaireCatalog: { defs: [] },
        app: {
            config: {
                withPostFail: over?.withPostFail ?? false,
                withColorRequired: over?.withColorRequired ?? false,
                requireClientType: over?.requireClientType ?? false,
                withCheckPresentation: !!over?.withCheckPresentation,
            },
            bitrix: over?.bitrix ?? { company: null },
        },
    }) as unknown as RootState;

describe('validateSend — гейт «Без плана» (isActive)', () => {
    it('план активен и пуст — требуются тип и название', () => {
        const { result } = validateSend(makeState());
        expect(result.errors.type).toBe('Не выбран тип звонка');
        expect(result.errors.name).toBeTruthy();
        expect(result.isError).toBe(true);
    });

    it('«Без плана» (isActive=false) — тип и название не требуются', () => {
        const { result } = validateSend(makeState({ isPlanActive: false }));
        expect(result.errors.type).toBeFalsy();
        expect(result.errors.name).toBeFalsy();
        expect(result.isError).toBe(false);
    });

    it('комментарий обязателен и при «Без плана»', () => {
        const { result } = validateSend(
            makeState({ isPlanActive: false, comment: '' }),
        );
        expect(result.errors.comment).toBe('Напишите комментарий');
    });
});

describe('validateSend — срок плана', () => {
    it('срок пустой — отправка блокируется', () => {
        const { result } = validateSend(makeState({ planDate: '' }));
        expect(result.errors.planDeadline).toBeTruthy();
        expect(result.isError).toBe(true);
    });

    it('срок неразбираемый — отправка блокируется', () => {
        const { result } = validateSend(makeState({ planDate: 'завтра' }));
        expect(result.errors.planDeadline).toBeTruthy();
    });

    it('корректный срок — ошибки нет', () => {
        const { result } = validateSend(
            makeState({ planDate: '2026-08-26 15:00' }),
        );
        expect(result.errors.planDeadline).toBeFalsy();
    });

    it('ISO дедлайна задачи (перенос) — ошибки нет', () => {
        const { result } = validateSend(
            makeState({ planDate: '2026-08-26T03:00:00+03:00' }),
        );
        expect(result.errors.planDeadline).toBeFalsy();
    });

    it('«Без плана» — срок не требуется', () => {
        const { result } = validateSend(
            makeState({ isPlanActive: false, planDate: '' }),
        );
        expect(result.errors.planDeadline).toBeFalsy();
        expect(result.isError).toBe(false);
    });

    it('финальный статус (Отказ) — срок не требуется', () => {
        const { result } = validateSend(
            makeState({
                workStatus: 'notCa',
                notCaTypeCode: 'op_lead_not_ca_type1',
                planDate: '',
            }),
        );
        expect(result.errors.planDeadline).toBeFalsy();
    });
});

describe('validateSend — статус «Не ЦА»', () => {
    it('без типа «не ЦА» отправка не проходит', () => {
        const { result } = validateSend(makeState({ workStatus: 'notCa' }));
        expect(result.errors.notCaType).toBe('Выберите тип «не ЦА»');
    });

    it('с типом — ошибки нет, план не требуется (статус финальный)', () => {
        const { result } = validateSend(
            makeState({
                workStatus: 'notCa',
                notCaTypeCode: 'op_lead_not_ca_type1',
            }),
        );
        expect(result.errors.notCaType).toBeFalsy();
        // isNoWork: тип/название плана не требуются даже при активном плане.
        expect(result.errors.type).toBeFalsy();
        expect(result.isError).toBe(false);
    });

    it('дата следующего звонка при «Не ЦА» НЕ требуется даже на withPostFail', () => {
        const { result } = validateSend(
            makeState({
                workStatus: 'notCa',
                notCaTypeCode: 'op_lead_not_ca_type1',
                withPostFail: true,
            }),
        );
        expect(result.errors.postFailDate).toBeFalsy();
    });

    it('обычный отказ на withPostFail всё ещё требует дату', () => {
        const { result } = validateSend(
            makeState({ workStatus: 'fail', withPostFail: true }),
        );
        expect(result.errors.postFailDate).toBeTruthy();
    });
});

describe('validateSend — продажа только с компанией (владелец, 06.10.2026)', () => {
    const sale = (bitrix: { company?: unknown; deal?: unknown; lead?: unknown }) =>
        validateSend(
            makeState({ workStatus: 'success', isPlanActive: false, bitrix }),
        ).result.errors[EV_ERROR_CODE.WORK_STATUS];

    const NEEDS_COMPANY =
        'Продажу нельзя оформить без компании — привяжите компанию к сделке';

    it('компания — продажу оформить можно', () => {
        expect(sale({ company: { ID: '5' } })).toBeFalsy();
    });

    it('сделка без компании — нельзя: компанию надо добавить в сделку', () => {
        expect(sale({ company: null, deal: { ID: '27537' } })).toBe(
            NEEDS_COMPANY,
        );
    });

    it('чистый лид — нельзя', () => {
        expect(sale({ company: null, deal: null, lead: { ID: '9' } })).toBe(
            NEEDS_COMPANY,
        );
    });
});

/*
 * Чек-лист презентации даёт комментарий (решение владельца 27.10.2026).
 * Валидация идёт раньше, чем отправка открывает чек-лист, поэтому без этого
 * правила пустой комментарий останавливал менеджера до чек-листа.
 */
describe('validateSend — комментарий из чек-листа презентации', () => {
    const commentError = (state: RootState) =>
        validateSend(state).result.errors[EV_ERROR_CODE.COMMENT];

    it('чек-листа нет — пустой комментарий требуется, как раньше', () => {
        expect(commentError(makeState({ comment: '' }))).toBe(
            'Напишите комментарий',
        );
    });

    it('чек-лист применим и ещё не подтверждён — комментарий не требуется', () => {
        expect(
            commentError(makeState({ comment: '', withCheckPresentation: true })),
        ).toBeFalsy();
    });

    it('подтверждён с ответами — комментарий не требуется', () => {
        expect(
            commentError(
                makeState({
                    comment: '',
                    withCheckPresentation: true,
                    checklistConfirmed: true,
                    checklistAnswers: { xo_need: 'нужна искра' },
                }),
            ),
        ).toBeFalsy();
    });

    // Подтвердили пустой отчёт — текста нет, комментарий снова нужен.
    it('подтверждён без ответов — комментарий требуется', () => {
        expect(
            commentError(
                makeState({
                    comment: '',
                    withCheckPresentation: true,
                    checklistConfirmed: true,
                    checklistAnswers: {},
                }),
            ),
        ).toBe('Напишите комментарий');
    });
});

/*
 * Отчёт о презентации на месте комментария (решения владельца 01–02.12):
 * пять пунктов обязательны, комментарий под отчётом необязателен, прогноз
 * по компании после презентации не требуется.
 */
describe('validateSend — отчёт о презентации', () => {
    const FILLED = {
        op_xvost_desire: 'Хочу — что понравилось: поиск',
        op_xvost_offered: 'Проф, 15 000',
        op_xvost_price_reaction: 'Дорого',
        op_xvost_decision_process: 'Решает директор',
        op_xvost_decision_way: 'Созвон в пятницу',
    };

    const errorsOf = (over: Parameters<typeof makeState>[0]) =>
        validateSend(makeState({ isPlanActive: false, ...over })).result
            .errors;

    it('обязательные пункты не заполнены — отправка стоит', () => {
        const errors = errorsOf({
            withCheckPresentation: true,
            reportAnswers: { op_xvost_desire: 'Хочу' },
        });

        expect(errors[EV_ERROR_CODE.PRESENTATION_REPORT]).toBe(
            'Заполните обязательные пункты отчёта о презентации',
        );
    });

    it('пять пунктов заполнены, комментарий пуст — отправка проходит', () => {
        const { result } = validateSend(
            makeState({
                isPlanActive: false,
                comment: '',
                withCheckPresentation: true,
                reportAnswers: FILLED,
            }),
        );

        expect(result.errors[EV_ERROR_CODE.PRESENTATION_REPORT]).toBeFalsy();
        expect(result.errors[EV_ERROR_CODE.COMMENT]).toBeFalsy();
        expect(result.isError).toBe(false);
    });

    it('«Желание» без выбора не закрывает пункт', () => {
        expect(
            errorsOf({
                withCheckPresentation: true,
                reportAnswers: {
                    ...FILLED,
                    op_xvost_desire: 'Первое впечатление хорошее',
                },
            })[EV_ERROR_CODE.PRESENTATION_REPORT],
        ).toBeTruthy();
    });

    it('презентации нет — отчёт не требуется, комментарий — как раньше', () => {
        const errors = errorsOf({ comment: '', reportAnswers: {} });

        expect(errors[EV_ERROR_CODE.PRESENTATION_REPORT]).toBeFalsy();
        expect(errors[EV_ERROR_CODE.COMMENT]).toBe('Напишите комментарий');
    });

    it('прогноз по компании после презентации не требуется', () => {
        const { isColorRequiredError } = validateSend(
            makeState({
                isPlanActive: false,
                withCheckPresentation: true,
                reportAnswers: FILLED,
                withColorRequired: true,
                bitrix: { company: { ID: '5' } },
            }),
        );

        expect(isColorRequiredError).toBe(false);
    });

    /*
     * Портал без формы отчёта (with_check_presentation выключена): после
     * проведённой презентации всё как на проде — комментарий обязателен,
     * прогноз требуется, отчёта о презентации нет.
     */
    it('форма выключена, презентация проведена — комментарий и прогноз как раньше', () => {
        const { result, isColorRequiredError } = validateSend(
            makeState({
                isPlanActive: false,
                comment: '',
                presentationDone: true,
                reportAnswers: {},
                withColorRequired: true,
                bitrix: { company: { ID: '5' } },
            }),
        );

        expect(result.errors[EV_ERROR_CODE.COMMENT]).toBe(
            'Напишите комментарий',
        );
        expect(result.errors[EV_ERROR_CODE.PRESENTATION_REPORT]).toBeFalsy();
        expect(isColorRequiredError).toBe(true);
    });

    it('без презентации прогноз на withColorRequired требуется, как раньше', () => {
        const { isColorRequiredError } = validateSend(
            makeState({
                isPlanActive: false,
                withColorRequired: true,
                bitrix: { company: { ID: '5' } },
            }),
        );

        expect(isColorRequiredError).toBe(true);
    });
});

/*
 * Обязательный тип клиента (requireClientType, 10.12.2026) — по правилам
 * обязательного прогноза: только при компании и не при недозвоне.
 */
describe('validateSend — обязательный тип клиента', () => {
    const withCompany = (value: string) => ({
        company: { ID: '5', [CLIENT_TYPE_UF]: value },
    });

    it('настройка включена, у компании типа нет — ошибка', () => {
        const { result } = validateSend(
            makeState({
                isPlanActive: false,
                requireClientType: true,
                bitrix: withCompany(''),
            }),
        );
        expect(result.errors[EV_ERROR_CODE.CLIENT_TYPE]).toBe(
            'Выберите тип клиента',
        );
        expect(result.isError).toBe(true);
    });

    it('тип выбран — ошибки нет', () => {
        const { result } = validateSend(
            makeState({
                isPlanActive: false,
                requireClientType: true,
                bitrix: withCompany('5697'),
            }),
        );
        expect(result.errors[EV_ERROR_CODE.CLIENT_TYPE]).toBeFalsy();
        expect(result.isError).toBe(false);
    });

    it('без компании, при недозвоне, без поля и без настройки — не требуется', () => {
        const cases = [
            makeState({ isPlanActive: false, requireClientType: true }),
            makeState({
                isPlanActive: false,
                requireClientType: true,
                isNoResult: true,
                bitrix: withCompany(''),
            }),
            makeState({
                isPlanActive: false,
                requireClientType: true,
                withClientTypeField: false,
                bitrix: withCompany(''),
            }),
            makeState({ isPlanActive: false, bitrix: withCompany('') }),
        ];
        for (const state of cases) {
            expect(
                validateSend(state).result.errors[EV_ERROR_CODE.CLIENT_TYPE],
            ).toBeFalsy();
        }
    });
});

/*
 * Обязательный источник продажи (requireSaleSource, 21.12.2026): при
 * продаже нужен хотя бы один источник из каталога; постпродажа и ТМЦ —
 * без требования.
 */
describe('validateSend — обязательный источник продажи', () => {
    const CATALOG = JSON.stringify([
        { code: 'sale_src_xo', title: 'ХО', types: ['sale'] },
    ]);
    const saleState = (over: {
        require?: boolean;
        checked?: boolean;
        planCode?: string;
    }): RootState => {
        const base = makeState({
            isPlanActive: false,
            workStatus: 'success',
            bitrix: { company: { ID: '5' } },
        }) as unknown as Record<string, Record<string, unknown>>;
        return {
            ...base,
            app: {
                ...base.app,
                config: {
                    ...(base.app?.config as object),
                    eventTags: CATALOG,
                    requireSaleSource: over.require ?? true,
                },
            },
            eventPlan: {
                ...base.eventPlan,
                type: {
                    items: [],
                    current: over.planCode ? { code: over.planCode } : null,
                },
            },
            eventTask: { current: null, tasks: [] },
            eventSale: {
                presDeals: { items: [], current: null },
                presRecords: { items: [], status: 'idle' },
            },
            saleSource: {
                eventKey: 'new:5::',
                overrides: over.checked ? { sale_src_xo: true } : {},
            },
        } as unknown as RootState;
    };

    it('не отмечен ни один — ошибка и отправка стоит', () => {
        const { result } = validateSend(saleState({}));
        expect(result.errors[EV_ERROR_CODE.SALE_SOURCE]).toBe(
            'Выберите источник продажи',
        );
        expect(result.isError).toBe(true);
    });

    it('отмечен — ошибки нет', () => {
        const { result } = validateSend(saleState({ checked: true }));
        expect(result.errors[EV_ERROR_CODE.SALE_SOURCE]).toBeFalsy();
        expect(result.isError).toBe(false);
    });

    it('пропуск — пункт «Источник продажи» в окне «Осталось заполнить»', () => {
        const state = {
            ...saleState({}),
            leadMarks: { status: 'idle', byId: {} },
        } as unknown as RootState;
        expect(getSendPreflight(state).items.map(item => item.kind)).toContain(
            'saleSource',
        );
    });

    it('постпродажа и выключенная настройка — не требуется', () => {
        for (const state of [
            saleState({ planCode: 'supply' }),
            saleState({ require: false }),
        ]) {
            expect(
                validateSend(state).result.errors[EV_ERROR_CODE.SALE_SOURCE],
            ).toBeFalsy();
        }
    });
});
