import { describe, expect, it, vi } from 'vitest';

// Барель отчёта о презентации тянет UI формы — подменяем его настоящими
// селекторами (без вёрстки): текст отчёта в описании события проверяется.
vi.mock('@/modules/features/AfterPresentation', async () => ({
    ...(await import(
        '@/modules/features/AfterPresentation/lib/check-presentation.selectors'
    )),
}));

import type { RootState } from '@/modules/app/model/store';
import { answerKey } from '@/modules/entities/Questionnaire/lib/answer-key';
import { FALLBACK_CATALOG } from '@/modules/entities/Questionnaire/data/fallback-catalog';
import type { QuestionnaireDef } from '@/modules/entities/Questionnaire/model/questionnaire.type';
import { EV_PLAN_PROP } from '@/modules/entities/EventPlan/type/event-plan-type';
import { EV_REPORT_PROP } from '@/modules/entities/EventReport/type/event-report-type';
import { PresentationProp } from '@/modules/entities/EventPresentation/model/PresSlice';
import {
    DEPARTAMENT_STATE_PROP,
    DUSER_ROLE,
} from '@/modules/features/Departament/type/department-type';
// Прямой путь: барель фичи в этом файле замокан ради UI-диалога.
import { checkPresentationData } from '@/modules/features/AfterPresentation/data/check-presentation';
import { buildFlowPayload } from './build-flow-payload';

/**
 * Блок продажи: ответы dto-канала уезжают по `dtoPath` каталога, а не по
 * коду поля.
 *
 * Раньше сборка читала `valueByCode['OPPORTUNITY']` и
 * `['first_pay_date']` строковыми литералами. С портальным каталогом это
 * ломается молча в обе стороны: переименовали вопрос — сумма сделки уехала
 * пустой; завели чужой вопрос с кодом `OPPORTUNITY` — он подменил сумму.
 * Проверяется и то, что на встроенном каталоге payload остался прежним.
 */
const SALE_AMOUNT_KEY = answerKey('sale', 'OPPORTUNITY');
const SALE_DATE_KEY = answerKey('sale', 'first_pay_date');

const makeState = (over?: {
    workStatus?: string;
    answers?: Record<string, string>;
    comment?: string;
    defs?: QuestionnaireDef[];
    /** подтверждённые ответы опросника «5К»/«Хвост» */
    survey?: Record<string, string>;
    /** режим руководителя: кто отправляет и на кого записано дело */
    head?: {
        me: { ID: number; NAME?: string; LAST_NAME?: string } | null;
        responsibleId: number;
        subordinateIds: number[];
        enabled?: boolean;
    };
    /** идёт быстрый итог («Продажа» / «Отказ») */
    quickOutcome?: boolean;
    /** «работать как»: суперпользователь за сотрудника */
    impersonation?: {
        realUser: { ID: number; NAME?: string; LAST_NAME?: string };
        target: { ID: number; NAME?: string; LAST_NAME?: string };
    };
}): RootState =>
    ({
        app: {
            domain: 'demo.bitrix24.ru',
            config: { withCheckPresentation: true },
            bitrix: {
                from: 'CRM_DEAL_DETAIL_ACTIVITY',
                company: null,
                deal: { ID: '10' },
                lead: null,
                task: null,
                user: over?.head?.me ?? null,
                placement: null,
            },
        },
        // Режим руководителя: по умолчанию пользователь — обычный менеджер.
        headMode: {
            status: 'ready',
            enabled: over?.head?.enabled ?? true,
            subordinateIds: over?.head?.subordinateIds ?? [],
            isSuperUser: false,
        },
        // «Работать как»: по умолчанию выключен.
        impersonation: over?.impersonation ?? {
            realUser: null,
            target: null,
        },
        eventReport: {
            report: {
                [EV_REPORT_PROP.COMMENT]: over?.comment ?? 'поговорили',
                [EV_REPORT_PROP.WORK_STATUS]: {
                    current: { code: over?.workStatus ?? 'success' },
                },
                [EV_REPORT_PROP.NORESULT_REASON]: { current: null },
                [EV_REPORT_PROP.FAIL_TYPE]: { current: null },
                [EV_REPORT_PROP.FAIL_REASON]: { current: null },
            },
        },
        eventPlan: {
            [EV_PLAN_PROP.IS_ACTIVE]: false,
            [EV_PLAN_PROP.IS_IMPORTANT]: false,
            [EV_PLAN_PROP.NAME]: '',
            [EV_PLAN_PROP.DATE]: null,
            [EV_PLAN_PROP.TYPE]: { items: [], current: null },
        },
        department: {
            [DEPARTAMENT_STATE_PROP.MODE]: { current: null },
            [DEPARTAMENT_STATE_PROP.PLAN]: {
                [DUSER_ROLE.RESPONSIBLE]: {
                    current: over?.head
                        ? { ID: over.head.responsibleId }
                        : null,
                },
                [DUSER_ROLE.CREATED_BY]: { current: null },
            },
        },
        eventPresentation: {
            [PresentationProp.COUNT]: 0,
            [PresentationProp.IS_PRESENTATION_DONE]: Boolean(over?.survey),
            [PresentationProp.IS_UNPLANNED_PRESENTATION]: false,
        },
        // Опросник «5К»/«Хвост»: инициализирован ровно тогда, когда кейс о
        // нём — иначе payload остаётся прежним (старое поведение).
        afterPresentation: {
            initialized: Boolean(over?.survey),
            checkPresentation: {
                items: checkPresentationData,
                committed: over?.survey ?? {},
            },
        },
        portal: { portal: null },
        contact: { current: { plan: null, report: null } },
        eventSale: { presDeals: { current: null } },
        eventItemMenu: { type: 'result' },
        eventTask: { current: null, tasks: [] },
        taskLeadLinks: { selectedIds: [] },
        // Быстрый итог: по умолчанию его нет — отчёт обычный.
        quickOutcome: {
            kind: over?.quickOutcome ? 'fail' : null,
            isOpen: Boolean(over?.quickOutcome),
            ownerId: over?.quickOutcome
                ? (over.head?.responsibleId ?? null)
                : null,
            restore: null,
        },
        presentationLeadLink: {
            resolved: false,
            noLink: false,
            selectedLeadId: null,
            siteStatusCode: null,
        },
        // Перехват клиента не спрашивали — поля в payload нет.
        clientTakeover: { confirmed: null },
        leadRequest: { finalSync: { notCaTypeCode: null, note: '' } },
        eventLead: { lead: null },
        eventPostFail: { postFailDate: null },
        returnToTmc: { menu: { isActive: false }, tmcDeals: [] },
        callChecklist: { valueByKey: over?.answers ?? {} },
        // Состав анкет движок читает из стора; каталога портала нет —
        // работает встроенный набор.
        questionnaireCatalog: { defs: over?.defs ?? FALLBACK_CATALOG },
    }) as unknown as RootState;

const saleOf = (state: RootState) =>
    buildFlowPayload(state).sale as {
        opportunity?: number;
        firstPayDate?: string;
    };

describe('payload отправки: чек-лист продажи (dto-канал)', () => {
    it('ответы уезжают по dtoPath каталога', () => {
        const sale = saleOf(
            makeState({
                answers: {
                    [SALE_AMOUNT_KEY]: '150000',
                    [SALE_DATE_KEY]: '2026-09-01',
                },
            }),
        );

        expect(sale.opportunity).toBe(150000);
        expect(sale.firstPayDate).toBe('2026-09-01');
    });

    it('ответ по коду поля (прежний ключ) в payload не попадает', () => {
        const sale = saleOf(
            makeState({
                answers: {
                    OPPORTUNITY: '999999',
                    first_pay_date: '2026-01-01',
                },
            }),
        );

        expect(sale.opportunity).toBeUndefined();
        expect(sale.firstPayDate).toBeUndefined();
    });

    it('чужой вопрос с кодом OPPORTUNITY сумму сделки не подменяет', () => {
        const sale = saleOf(
            makeState({
                answers: {
                    [answerKey('refine', 'OPPORTUNITY')]: '1',
                    [SALE_AMOUNT_KEY]: '150000',
                },
            }),
        );

        expect(sale.opportunity).toBe(150000);
    });

    it('ноль и мусор не уезжают — бэк не должен обнулять сумму', () => {
        expect(
            saleOf(makeState({ answers: { [SALE_AMOUNT_KEY]: '0' } }))
                .opportunity,
        ).toBeUndefined();
        expect(
            saleOf(makeState({ answers: { [SALE_AMOUNT_KEY]: 'нет' } }))
                .opportunity,
        ).toBeUndefined();
        expect(
            saleOf(makeState({ answers: { [SALE_DATE_KEY]: '' } }))
                .firstPayDate,
        ).toBeUndefined();
    });

    it('у каждого вопроса dto-канала объявлен адрес в payload', () => {
        // Вопрос без `dtoPath` рисуется, требует ответа — и никуда его не
        // отправляет: ответ теряется молча.
        const dtoFields = FALLBACK_CATALOG.flatMap(def => def.items).filter(
            field => field.channel === 'dto',
        );

        expect(dtoFields.length).toBeGreaterThan(0);
        for (const field of dtoFields) {
            expect(field.dtoPath).toBeTruthy();
        }
    });

    it('статус работы не «Продажа» — блока значений нет вовсе', () => {
        const sale = saleOf(
            makeState({
                workStatus: 'inJob',
                answers: {
                    [SALE_AMOUNT_KEY]: '150000',
                    [SALE_DATE_KEY]: '2026-09-01',
                },
            }),
        );

        expect(sale).not.toHaveProperty('opportunity');
        expect(sale).not.toHaveProperty('firstPayDate');
    });
});

/**
 * Канал `text`: ответ уходит в комментарий события. Порядок частей —
 * слова менеджера, ответы анкет, хвост презентации: запись истории
 * начинается с живого комментария, а не с заголовка блока.
 */
describe('payload отправки: ответы канала text в комментарии', () => {
    const TEXT_DEF: QuestionnaireDef = {
        code: 'report_call',
        title: 'Итог звонка',
        hint: null,
        purpose: 'report',
        presentation: 'inline',
        place: 'report',
        persist: 'onChange',
        conditions: [{ kind: 'always', values: [] }],
        configKey: null,
        legacyChecklistId: null,
        sort: 10,
        items: [
            {
                code: 'client_words',
                title: 'Слова клиента',
                placeholder: null,
                hint: null,
                groupTitle: null,
                sort: 10,
                control: 'text',
                isRequired: false,
                requireChange: false,
                staleAfterDays: null,
                channel: 'text',
                dtoPath: null,
                target: { mode: 'auto', entity: null },
                smart: null,
                isNative: false,
                field: null,
                legacyFieldCode: null,
                options: [],
            },
        ],
    };

    const descriptionOf = (state: RootState): string =>
        (buildFlowPayload(state).report as { description: string }).description;

    it('ответ приписан к комментарию менеджера блоком', () => {
        const description = descriptionOf(
            makeState({
                defs: [TEXT_DEF],
                answers: {
                    [answerKey('report_call', 'client_words')]: 'дорого',
                },
            }),
        );

        expect(description).toBe(
            'поговорили\n\n— Итог звонка —\n· Слова клиента: дорого',
        );
    });

    it('ответов нет — комментарий ровно тот, что написал менеджер', () => {
        expect(descriptionOf(makeState({ defs: [TEXT_DEF] }))).toBe(
            'поговорили',
        );
    });

    it('менеджер ничего не написал — уезжает только блок ответов', () => {
        const description = descriptionOf(
            makeState({
                comment: '',
                defs: [TEXT_DEF],
                answers: {
                    [answerKey('report_call', 'client_words')]: 'дорого',
                },
            }),
        );

        expect(description).toBe('— Итог звонка —\n· Слова клиента: дорого');
    });
});

/**
 * Ответы канала `smart` — отдельным конвертом верхнего уровня.
 *
 * Их адресат — поле ЭЛЕМЕНТА смарта (презентации, ЗПР), которого на момент
 * ответа ещё нет: элемент создаёт или закрывает сам поток этого отчёта, он
 * же и раскладывает ответы. Поэтому конверт адресуется КОДАМИ каталога, а не
 * UF-именами и не идентификаторами Битрикса, и уезжает рядом с отчётом, а не
 * внутри блока `sale` (анкета бывает и планировочной).
 */
describe('payload: ответы анкет в элемент смарта', () => {
    const SMART_DEF: QuestionnaireDef = {
        code: 'presentation_survey',
        title: 'Анкета презентации',
        hint: null,
        purpose: 'report',
        presentation: 'inline',
        place: 'report',
        persist: 'onChange',
        conditions: [{ kind: 'always', values: [] }],
        configKey: null,
        legacyChecklistId: null,
        sort: 10,
        items: [
            {
                code: 'client_promise',
                title: 'Обещание клиента',
                placeholder: null,
                hint: null,
                groupTitle: null,
                sort: 10,
                control: 'string',
                isRequired: false,
                requireChange: false,
                staleAfterDays: null,
                channel: 'smart',
                dtoPath: null,
                target: { mode: 'entity', entity: 'smart' },
                smart: { kind: 'presentation', entityTypeId: 1058 },
                isNative: false,
                field: { name: 'UF_CRM_94_CLIENT_PROMISE', type: 'string' },
                legacyFieldCode: null,
                options: [],
            },
        ],
    };

    const descriptionOf = (state: RootState): string =>
        (buildFlowPayload(state).report as { description: string }).description;

    const answersOf = (state: RootState) =>
        (
            buildFlowPayload(state) as unknown as {
                questionnaireAnswers?: unknown;
            }
        ).questionnaireAnswers;

    it('ответ уезжает конвертом «анкета — вопрос — значение»', () => {
        expect(
            answersOf(
                makeState({
                    defs: [SMART_DEF],
                    answers: {
                        [answerKey('presentation_survey', 'client_promise')]:
                            'Оплатит в пятницу',
                    },
                }),
            ),
        ).toEqual([
            {
                questionnaire: 'presentation_survey',
                item: 'client_promise',
                value: 'Оплатит в пятницу',
            },
        ]);
    });

    it('ответов нет — поля нет вовсе, а не пустой список', () => {
        // Бэк отличает «не прислали» (прежнее поведение) от «прислали
        // пусто»: старый фрейм этого поля не шлёт совсем и обязан работать
        // как раньше.
        expect(answersOf(makeState({ defs: [SMART_DEF] }))).toBeUndefined();
    });

    it('встроенный каталог payload не меняет — fallback цел', () => {
        expect(answersOf(makeState())).toBeUndefined();
    });

    it('ответ смарта в блок продажи и в комментарий не протекает', () => {
        // Каждый канал уезжает своей дорогой: подмешать смарт-ответ в сумму
        // сделки или в текст события значило бы разослать один ответ дважды.
        const state = makeState({
            defs: [SMART_DEF],
            answers: {
                [answerKey('presentation_survey', 'client_promise')]:
                    'Оплатит в пятницу',
            },
        });

        expect(saleOf(state).opportunity).toBeUndefined();
        expect(descriptionOf(state)).toBe('поговорили');
    });
});

/**
 * Отчёт о презентации — внутри блока презентации.
 *
 * Он такой же ответ при отчёте, как портальная анкета: раскладывает его сам
 * поток, который создаёт презентационные сделки и элемент смарта.
 */
describe('payload: ответы отчёта о презентации', () => {
    const surveyOf = (state: RootState) =>
        (
            buildFlowPayload(state).presentation as unknown as {
                survey?: {
                    fiveK?: Record<string, string>;
                    talk?: Record<string, string>;
                    xvost?: string;
                    fiveKSummary?: string;
                };
            }
        ).survey;

    it('система клиента — в fiveK, остальные пункты — в talk, обе сводки', () => {
        const survey = surveyOf(
            makeState({
                survey: {
                    op_xvost_desire: 'Хочу',
                    op_5k_competitor: 'Консультант',
                    op_pres_company_plan: 'Отправить КП',
                },
            }),
        );

        expect(survey).toEqual({
            talk: {
                op_xvost_desire: 'Хочу',
                op_pres_company_plan: 'Отправить КП',
            },
            fiveK: { op_5k_competitor: 'Консультант' },
            // Сводный «Хвост» — восемь пунктов отчёта по порядку.
            xvost:
                'С КАКОЙ СИСТЕМОЙ РАБОТАЕТ: Консультант\n' +
                'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ: Хочу\n' +
                'ПЛАНЫ ПО КОМПАНИИ: Отправить КП',
            fiveKSummary: 'КОНКУРЕНТ: Консультант',
        });
    });

    it('пустые ответы в payload не попадают', () => {
        const survey = surveyOf(
            makeState({
                survey: {
                    op_xvost_desire: '   ',
                    op_5k_competitor: 'Консультант',
                },
            }),
        );

        // Пунктов «Хвоста» в отчёте нет — его сводка не собирается (то же
        // правило, что у бэка: сводка — только при ответах её пунктов).
        expect(survey).toEqual({
            fiveK: { op_5k_competitor: 'Консультант' },
            fiveKSummary: 'КОНКУРЕНТ: Консультант',
        });
    });

    it('отчёт не заполняли — блока survey нет вовсе', () => {
        // Прежнее поведение: старые сборки фрейма его не шлют, и поток
        // обязан работать как раньше.
        expect(surveyOf(makeState())).toBeUndefined();
    });
});

/**
 * Комментарий под отчётом о презентации необязателен — но описание события
 * читают «ОП История», KPI и задача, и пустым оно уйти не должно.
 */
describe('payload: текст отчёта о презентации в описании события', () => {
    const descriptionOf = (state: RootState): string =>
        (buildFlowPayload(state).report as { description: string }).description;

    const SURVEY = {
        op_xvost_desire: 'Хочу — что понравилось: поиск',
        op_xvost_decision_way: 'Созвон в пятницу',
    };

    it('комментарий пуст — в описание уходит текст отчёта', () => {
        expect(descriptionOf(makeState({ comment: '', survey: SURVEY }))).toBe(
            [
                '— Отчёт о презентации —',
                'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ: Хочу — что понравилось: поиск',
                'О ЧЁМ ДОГОВОРИЛИСЬ: Созвон в пятницу',
            ].join('\n'),
        );
    });

    it('комментарий есть — сначала он, потом текст отчёта', () => {
        const description = descriptionOf(
            makeState({ comment: 'Клиент думает', survey: SURVEY }),
        );

        expect(description.startsWith('Клиент думает\n\n— Отчёт о презентации —')).toBe(
            true,
        );
    });
});

describe('payload: «работать как»', () => {
    const impersonatorOf = (state: RootState) =>
        (buildFlowPayload(state) as { impersonatedBy?: unknown })
            .impersonatedBy;

    it('суперпользователь за сотрудника — поле с ним самим', () => {
        const state = makeState({
            impersonation: {
                realUser: { ID: 447, NAME: 'Пётр', LAST_NAME: 'Петров' },
                target: { ID: 231, NAME: 'Анна', LAST_NAME: 'Сидорова' },
            },
        });

        expect(impersonatorOf(state)).toEqual({
            ID: 447,
            NAME: 'Петров Пётр',
        });
    });

    it('обычный отчёт — поля нет вовсе', () => {
        expect(impersonatorOf(makeState())).toBeUndefined();
    });
});

describe('payload: режим руководителя', () => {
    const HEAD = { ID: 481, NAME: 'Иван', LAST_NAME: 'Иванов' };
    const actingOf = (state: RootState) =>
        (buildFlowPayload(state) as { actingManager?: unknown }).actingManager;

    it('отчёт за сотрудника — пометка с именем руководителя', () => {
        const state = makeState({
            head: { me: HEAD, responsibleId: 231, subordinateIds: [231, 465] },
        });

        expect(actingOf(state)).toEqual({ ID: 481, NAME: 'Иванов Иван' });
        // Сам отчёт записан на сотрудника — он в plan.responsibility.
        expect(
            (
                buildFlowPayload(state).plan as {
                    responsibility?: { ID?: number };
                }
            ).responsibility?.ID,
        ).toBe(231);
    });

    it('обычный отчёт — поля нет вовсе', () => {
        expect(actingOf(makeState())).toBeUndefined();
    });

    it('дело записано на себя — поля нет', () => {
        const state = makeState({
            head: { me: HEAD, responsibleId: 481, subordinateIds: [231] },
        });

        expect(actingOf(state)).toBeUndefined();
    });

    it('сотрудник вне подчинения — поля нет', () => {
        const state = makeState({
            head: { me: HEAD, responsibleId: 700, subordinateIds: [231] },
        });

        expect(actingOf(state)).toBeUndefined();
    });

    it('режим выключен — поля нет', () => {
        const state = makeState({
            head: {
                me: HEAD,
                responsibleId: 231,
                subordinateIds: [231],
                enabled: false,
            },
        });

        expect(actingOf(state)).toBeUndefined();
    });
});

describe('payload: быстрый итог («Продажа» / «Отказ»)', () => {
    const ME = { ID: 11, NAME: 'Надежда', LAST_NAME: 'Карнаухова' };
    const actingOf = (state: RootState) =>
        (buildFlowPayload(state) as { actingManager?: unknown }).actingManager;

    it('итог за ответственного сделки — пометка «кто отправил», даже если он не подчинённый', () => {
        const state = makeState({
            head: { me: ME, responsibleId: 369, subordinateIds: [] },
            quickOutcome: true,
        });

        expect(actingOf(state)).toEqual({ ID: 11, NAME: 'Карнаухова Надежда' });
        // Сам отчёт записан на ответственного сделки.
        expect(
            (
                buildFlowPayload(state).plan as {
                    responsibility?: { ID?: number };
                }
            ).responsibility?.ID,
        ).toBe(369);
    });

    it('итог за самого себя — поля нет', () => {
        const state = makeState({
            head: { me: ME, responsibleId: 11, subordinateIds: [] },
            quickOutcome: true,
        });

        expect(actingOf(state)).toBeUndefined();
    });

    it('без быстрого итога чужой ответственный пометки не даёт', () => {
        const state = makeState({
            head: { me: ME, responsibleId: 369, subordinateIds: [] },
        });

        expect(actingOf(state)).toBeUndefined();
    });
});

/*
 * Признаки события (блок «Признаки», 10.12.2026): отмеченные коды уезжают
 * в report.tags; каталога нет или ничего не отмечено — поля нет вовсе.
 */
describe('payload: признаки события', () => {
    const tagsOf = (state: RootState) =>
        (buildFlowPayload(state).report as unknown as { tags?: string[] }).tags;
    const withCatalog = (overrides: Record<string, boolean>): RootState => {
        const state = makeState();
        return {
            ...state,
            app: {
                ...state.app,
                config: {
                    ...state.app.config,
                    eventTags: JSON.stringify([{ code: 'vip', title: 'VIP' }]),
                },
            },
            eventTags: { eventKey: 'new::10:', overrides },
        } as unknown as RootState;
    };

    it('отмеченный признак — в report.tags', () => {
        expect(tagsOf(withCatalog({ vip: true }))).toEqual(['vip']);
    });

    it('ничего не отмечено или каталога нет — поля нет', () => {
        expect(tagsOf(withCatalog({}))).toBeUndefined();
        expect(tagsOf(makeState())).toBeUndefined();
    });
});

/**
 * Источник продажи (21.12.2026): отмеченные источники уезжают в
 * sale.sources — не в report.tags, только при продаже и только если блок
 * был на экране (не постпродажа). Признак с двумя ролями, отмеченный
 * чипом признака, источником не становится.
 */
describe('payload: источники продажи', () => {
    const CATALOG = JSON.stringify([
        { code: 'law_forum', title: 'Юрфорум', types: ['presentation', 'sale'] },
        { code: 'sale_src_xo', title: 'ХО', types: ['sale'] },
        { code: 'vip', title: 'VIP', types: [] },
    ]);
    const withSources = (input: {
        workStatus?: string;
        sources?: Record<string, boolean>;
        tags?: Record<string, boolean>;
        planCode?: string;
    }): RootState => {
        const state = makeState({ workStatus: input.workStatus });
        return {
            ...state,
            app: {
                ...state.app,
                config: { ...state.app.config, eventTags: CATALOG },
            },
            eventPlan: {
                ...state.eventPlan,
                [EV_PLAN_PROP.TYPE]: {
                    items: [],
                    current: input.planCode ? { code: input.planCode } : null,
                },
            },
            eventTags: { eventKey: 'new::10:', overrides: input.tags ?? {} },
            eventSale: {
                presDeals: { items: [], current: null },
                presRecords: { items: [], status: 'idle' },
            },
            saleSource: {
                eventKey: 'new::10:',
                overrides: input.sources ?? {},
            },
        } as unknown as RootState;
    };
    const sourcesOf = (state: RootState) =>
        (buildFlowPayload(state).sale as { sources?: string[] }).sources;
    const tagsOf = (state: RootState) =>
        (buildFlowPayload(state).report as unknown as { tags?: string[] }).tags;

    it('продажа — отмеченные источники в sale.sources в порядке каталога', () => {
        const state = withSources({
            sources: { sale_src_xo: true, law_forum: true },
        });
        expect(sourcesOf(state)).toEqual(['law_forum', 'sale_src_xo']);
        expect(tagsOf(state)).toBeUndefined();
    });

    it('чип признака «Юрфорум» источником не становится', () => {
        const state = withSources({ tags: { law_forum: true, vip: true } });
        expect(sourcesOf(state)).toBeUndefined();
        expect(tagsOf(state)).toEqual(['vip']);
    });

    it('не продажа — источников нет, даже если отмечались', () => {
        expect(
            sourcesOf(
                withSources({
                    workStatus: 'fail',
                    sources: { sale_src_xo: true },
                }),
            ),
        ).toBeUndefined();
    });

    it('постпродажа — блока нет, источники не уходят', () => {
        expect(
            sourcesOf(
                withSources({
                    planCode: 'supply',
                    sources: { sale_src_xo: true },
                }),
            ),
        ).toBeUndefined();
    });

    it('ничего не отмечено — поля нет', () => {
        expect(sourcesOf(withSources({}))).toBeUndefined();
    });
});
