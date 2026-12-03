import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { PresentationProp } from '@/modules/entities/EventPresentation/model/PresSlice';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { checkPresentationData } from '../data/check-presentation';
import type { CheckPresentationValue } from '../type/check-presentation-type';
import {
    buildCheckPresentationSurvey,
    selectCheckPresentationSurvey,
} from './check-presentation.survey';

/**
 * Отчёт о презентации в payload отчёта: «С какой системой работает» — в
 * `fiveK`, остальные семь пунктов — в `talk`, обе сводки — всегда, поверх
 * ответов, уже лежащих на карточке; пустое не едет.
 */

/** Восемь пунктов и дата покупки — как их хранит форма. */
const REPORT: Record<string, CheckPresentationValue> = {
    op_pres_interlocutor_post: 'Главный бухгалтер',
    op_5k_competitor: 'Консультант, до марта, 12 000',
    op_xvost_desire: 'Хочу — что понравилось: судебная практика',
    op_xvost_offered: 'Проф, 15 000',
    op_xvost_price_reaction: 'Дорого, но обсуждаемо',
    op_xvost_decision_process: 'Решает директор',
    op_xvost_decision_way: 'Созвон в пятницу',
    op_pres_company_plan: 'Отправить КП',
    op_sale_date_prognoz: '2026-12-25',
};

/** Только пять обязательных пунктов — повторный отчёт с пропусками. */
const REQUIRED_ONLY: Record<string, CheckPresentationValue> = {
    op_xvost_desire: 'Не хочу — чего не хватило: цены',
    op_xvost_offered: 'Базовый, 9 000',
    op_xvost_price_reaction: 'Нормально',
    op_xvost_decision_process: 'Решает собственник',
    op_xvost_decision_way: 'Перезвонить через неделю',
};

const REPORT_SUMMARY = [
    'ДОЛЖНОСТЬ СОБЕСЕДНИКА: Главный бухгалтер',
    'С КАКОЙ СИСТЕМОЙ РАБОТАЕТ: Консультант, до марта, 12 000',
    'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ: Хочу — что понравилось: судебная практика',
    'КОМПЛЕКТ И ЦЕНА: Проф, 15 000',
    'РЕАКЦИЯ НА ЦЕНУ: Дорого, но обсуждаемо',
    'КТО И КАК ПРИНИМАЕТ РЕШЕНИЕ: Решает директор',
    'О ЧЁМ ДОГОВОРИЛИСЬ: Созвон в пятницу',
    'ПЛАНЫ ПО КОМПАНИИ: Отправить КП',
].join('\n');

/** Поля слепка: код реестра → суффикс bitrixId (префикс добавит findUfKey). */
const fields = (...codes: string[]) =>
    codes.map(code => ({ code, bitrixId: code.toUpperCase(), items: [] }));

const uf = (code: string): string => `UF_CRM_${code.toUpperCase()}`;

/** Все поля анкеты и сводки — на лиде и на сделке (как в реестре). */
const SURVEY_FIELDS = fields(
    'op_presentation_xvost',
    'op_presentation_5k',
    'op_pres_interlocutor_post',
    'op_pres_company_plan',
    'op_5k_client',
    'op_5k_company',
    'op_5k_colleagues',
    'op_5k_competitor',
    'op_5k_criteria',
    'op_xvost_desire',
    'op_xvost_offered',
    'op_xvost_price_reaction',
    'op_xvost_decision_process',
    'op_xvost_decision_way',
);

/** На компании — только сводки (детальных полей там нет). */
const COMPANY_FIELDS = fields('op_presentation_xvost', 'op_presentation_5k');

/**
 * Состояние с зафиксированным отчётом применимого события. По умолчанию —
 * встройка в сделку (строка сделки есть, ответов на ней нет).
 */
const makeState = (over?: {
    committed?: Record<string, CheckPresentationValue>;
    presentationDone?: boolean;
    withCheckPresentation?: boolean;
    lead?: Record<string, unknown> | null;
    /** Лид задачи (`eventLead`) — во встройке из сделки или компании. */
    taskLead?: Record<string, unknown> | null;
    deal?: Record<string, unknown> | null;
    company?: Record<string, unknown> | null;
}): RootState =>
    ({
        app: {
            config: {
                withCheckPresentation: over?.withCheckPresentation ?? true,
            },
            bitrix: {
                lead: over?.lead ?? null,
                deal: over?.deal === undefined ? { ID: '10' } : over.deal,
                company: over?.company ?? null,
            },
        },
        eventLead: { lead: over?.taskLead ?? null },
        portal: {
            portal: {
                lead: { bitrixfields: SURVEY_FIELDS },
                bitrixDeal: { bitrixfields: SURVEY_FIELDS },
                company: { bitrixfields: COMPANY_FIELDS },
            },
        },
        afterPresentation: {
            initialized: true,
            checkPresentation: {
                items: checkPresentationData,
                committed: over?.committed ?? REPORT,
            },
        },
        eventPresentation: {
            [PresentationProp.IS_PRESENTATION_DONE]:
                over?.presentationDone ?? true,
            [PresentationProp.IS_UNPLANNED_PRESENTATION]: false,
        },
        eventItemMenu: { type: EventItemResultType.RESULT },
    }) as unknown as RootState;

describe('buildCheckPresentationSurvey', () => {
    it('«С какой системой работает» — в fiveK, остальные семь — в talk', () => {
        const survey = buildCheckPresentationSurvey(
            REPORT,
            'сводка «5К»',
            'сводка «Хвоста»',
        );

        expect(survey).toEqual({
            fiveK: { op_5k_competitor: 'Консультант, до марта, 12 000' },
            talk: {
                op_pres_interlocutor_post: 'Главный бухгалтер',
                op_xvost_desire: 'Хочу — что понравилось: судебная практика',
                op_xvost_offered: 'Проф, 15 000',
                op_xvost_price_reaction: 'Дорого, но обсуждаемо',
                op_xvost_decision_process: 'Решает директор',
                op_xvost_decision_way: 'Созвон в пятницу',
                op_pres_company_plan: 'Отправить КП',
            },
            xvost: 'сводка «Хвоста»',
            fiveKSummary: 'сводка «5К»',
        });
    });

    it('пустые ответы и пустые сводки в payload не попадают', () => {
        // Пустая строка стёрла бы поле, которое мог заполнить кто-то другой:
        // «не прислали» и «прислали пусто» — разные вещи для бэка.
        const survey = buildCheckPresentationSurvey(
            {
                op_xvost_desire: '   ',
                op_pres_company_plan: '',
                op_5k_competitor: 'Консультант',
            },
            null,
            ' ',
        );

        expect(survey).toEqual({
            fiveK: { op_5k_competitor: 'Консультант' },
        });
    });

    it('ни одного ответа — блока нет вовсе, а не пустой объект', () => {
        expect(buildCheckPresentationSurvey({}, null)).toBeUndefined();
        expect(
            buildCheckPresentationSurvey(
                { op_sale_date_prognoz: '2026-12-25', op_xvost_offered: '' },
                null,
            ),
        ).toBeUndefined();
    });
});

describe('selectCheckPresentationSurvey', () => {
    it('восемь пунктов — обе сводки, «Хвост» из восьми пунктов по порядку', () => {
        const survey = selectCheckPresentationSurvey(makeState());

        expect(survey?.xvost).toBe(REPORT_SUMMARY);
        expect(survey?.fiveKSummary).toBe(
            'КОНКУРЕНТ: Консультант, до марта, 12 000',
        );
        // Дата покупки в блоки контракта не входит — её пишет фрейм-запись.
        expect(survey?.talk).not.toHaveProperty('op_sale_date_prognoz');
    });

    it('частичное перезаполнение: пропущенные пункты берутся с карточки', () => {
        const survey = selectCheckPresentationSurvey(
            makeState({
                committed: REQUIRED_ONLY,
                deal: {
                    [uf('op_pres_interlocutor_post')]: 'Главный бухгалтер',
                    [uf('op_5k_competitor')]: 'Консультант',
                    [uf('op_pres_company_plan')]: 'Отправить КП',
                    // Прежний ответ на тот же пункт — новый побеждает.
                    [uf('op_xvost_offered')]: 'Проф, 15 000',
                },
            }),
        );

        expect(survey?.talk).toEqual(REQUIRED_ONLY);
        expect(survey?.fiveK).toBeUndefined();
        expect(survey?.xvost).toBe(
            [
                'ДОЛЖНОСТЬ СОБЕСЕДНИКА: Главный бухгалтер',
                'С КАКОЙ СИСТЕМОЙ РАБОТАЕТ: Консультант',
                'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ: Не хочу — чего не хватило: цены',
                'КОМПЛЕКТ И ЦЕНА: Базовый, 9 000',
                'РЕАКЦИЯ НА ЦЕНУ: Нормально',
                'КТО И КАК ПРИНИМАЕТ РЕШЕНИЕ: Решает собственник',
                'О ЧЁМ ДОГОВОРИЛИСЬ: Перезвонить через неделю',
                'ПЛАНЫ ПО КОМПАНИИ: Отправить КП',
            ].join('\n'),
        );
        // Ответов «5К» в этом отчёте нет — сводку «Пять К» не трогаем
        // (то же правило, что у бэка).
        expect(survey).not.toHaveProperty('fiveKSummary');
    });

    it('прежние блоки «5К» с карточки остаются в сводке «Пять К»', () => {
        // Форма их больше не спрашивает, но и стирать не вправе: сводка
        // собирается поверх уже записанных ответов.
        const survey = selectCheckPresentationSurvey(
            makeState({
                lead: {
                    [uf('op_5k_client')]: 'Нормативка',
                    [uf('op_5k_criteria')]: 'Цена',
                    [uf('op_5k_competitor')]: 'Старый ответ',
                },
            }),
        );

        expect(survey?.fiveKSummary).toBe(
            [
                'КЛИЕНТ: Нормативка',
                'КОНКУРЕНТ: Консультант, до марта, 12 000',
                'КРИТЕРИИ ВЫБОРА: Цена',
            ].join('\n'),
        );
    });

    it('лида нет — сохранённое читается со сделки', () => {
        const survey = selectCheckPresentationSurvey(
            makeState({
                committed: { ...REQUIRED_ONLY, op_5k_competitor: 'Консультант' },
                deal: { [uf('op_5k_colleagues')]: 'Бухгалтер Ольга' },
            }),
        );

        expect(survey?.fiveKSummary).toBe(
            'КОЛЛЕГИ: Бухгалтер Ольга\nКОНКУРЕНТ: Консультант',
        );
    });

    /*
     * Встройка в сделку, детальных полей «5К» на ней нет (презентация была
     * до переделки или сделка новая), а сводка есть. Сводка этого отчёта
     * встаёт ПОВЕРХ неё, как у бэка, — иначе «Пять К» сжалась бы до
     * «КОНКУРЕНТ: …» и затёрла прежние блоки на компании, сделке и лиде.
     */
    it('сделка со сводкой без детальных полей — сводка дополняется, а не сжимается', () => {
        const survey = selectCheckPresentationSurvey(
            makeState({
                committed: { ...REQUIRED_ONLY, op_5k_competitor: 'Консультант' },
                deal: {
                    ID: '10',
                    [uf('op_presentation_5k')]:
                        'КЛИЕНТ: Нормативка\nКОНКУРЕНТ: Гарант\nКОЛЛЕГИ: Ольга',
                    [uf('op_presentation_xvost')]:
                        'ДОЛЖНОСТЬ СОБЕСЕДНИКА: Бухгалтер',
                },
            }),
        );

        expect(survey?.fiveKSummary).toBe(
            'КЛИЕНТ: Нормативка\nКОНКУРЕНТ: Консультант\nКОЛЛЕГИ: Ольга',
        );
        expect(survey?.xvost?.split('\n')[0]).toBe(
            'ДОЛЖНОСТЬ СОБЕСЕДНИКА: Бухгалтер',
        );
        expect(survey?.xvost).toContain(
            'С КАКОЙ СИСТЕМОЙ РАБОТАЕТ: Консультант',
        );
    });

    it('прежняя сводка на лиде побеждает сводку компании (лид → сделка → компания)', () => {
        const survey = selectCheckPresentationSurvey(
            makeState({
                committed: { ...REQUIRED_ONLY, op_5k_competitor: 'Консультант' },
                lead: { [uf('op_presentation_5k')]: 'КЛИЕНТ: С лида' },
                company: {
                    ID: '5',
                    [uf('op_presentation_5k')]: 'КЛИЕНТ: С компании',
                },
            }),
        );

        expect(survey?.fiveKSummary).toBe(
            'КЛИЕНТ: С лида\nКОНКУРЕНТ: Консультант',
        );
    });

    /*
     * Встройка из сделки: лида встройки нет, а бэк читает лид задачи (его
     * фронт шлёт как `dto.lead`). Фрейм обязан читать тот же лид — иначе
     * его сводка, которая у бэка побеждает, теряла бы ответы лида.
     */
    it('лида встройки нет — читается лид задачи', () => {
        const survey = selectCheckPresentationSurvey(
            makeState({
                committed: { ...REQUIRED_ONLY, op_5k_competitor: 'Консультант' },
                taskLead: {
                    ID: '77',
                    [uf('op_5k_client')]: 'С лида задачи',
                    [uf('op_pres_company_plan')]: 'Тендер в мае',
                },
            }),
        );

        expect(survey?.fiveKSummary).toBe(
            'КЛИЕНТ: С лида задачи\nКОНКУРЕНТ: Консультант',
        );
        expect(survey?.xvost).toContain('ПЛАНЫ ПО КОМПАНИИ: Тендер в мае');
    });

    it('лид встройки есть — лид задачи не читается', () => {
        const survey = selectCheckPresentationSurvey(
            makeState({
                committed: { ...REQUIRED_ONLY, op_5k_competitor: 'Консультант' },
                lead: { ID: '1', [uf('op_5k_client')]: 'С лида встройки' },
                taskLead: { ID: '77', [uf('op_5k_client')]: 'С лида задачи' },
            }),
        );

        expect(survey?.fiveKSummary).toBe(
            'КЛИЕНТ: С лида встройки\nКОНКУРЕНТ: Консультант',
        );
    });

    it('сохранённого нет, «5К» не отвечали — пустой сводки «Пять К» нет', () => {
        const survey = selectCheckPresentationSurvey(
            makeState({ committed: REQUIRED_ONLY }),
        );

        expect(survey).not.toHaveProperty('fiveKSummary');
        expect(survey?.xvost).toContain('КОМПЛЕКТ И ЦЕНА: Базовый, 9 000');
    });

    it('отчёт не заполняли — блока нет', () => {
        expect(
            selectCheckPresentationSurvey(makeState({ committed: {} })),
        ).toBeUndefined();
    });

    it('режим ТМЦ — отчёт неприменим: ТМЦ его не заполняет', () => {
        const state = makeState();
        (state as unknown as { department: unknown }).department = {
            mode: { current: { id: 1, code: 'tmc', name: 'Менеджер ТМЦ' } },
        };

        expect(selectCheckPresentationSurvey(state)).toBeUndefined();
    });

    it('отчёт неприменим к событию — ответы в чужой отчёт не подмешиваются', () => {
        expect(
            selectCheckPresentationSurvey(
                makeState({ presentationDone: false }),
            ),
        ).toBeUndefined();
    });

    it('форма на портале выключена — блока нет, хоть презентация и проведена', () => {
        expect(
            selectCheckPresentationSurvey(
                makeState({ withCheckPresentation: false }),
            ),
        ).toBeUndefined();
    });

    /*
     * Отправка мимо шага отчёта («Вернуть в ТМЦ» зовёт sendEvent сразу):
     * ответов в снимке нет — сводки, собранные из одной карточки, не
     * уезжают и те же поля ещё раз не переписывают.
     */
    it('в этой сессии отчёт не заполняли — сводок с карточки не шлём', () => {
        const deal = {
            ID: '10',
            [uf('op_xvost_offered')]: 'Проф',
            [uf('op_5k_competitor')]: 'Консультант',
        };

        expect(
            selectCheckPresentationSurvey(makeState({ committed: {}, deal })),
        ).toBeUndefined();
        expect(
            selectCheckPresentationSurvey(
                makeState({
                    committed: { op_sale_date_prognoz: '2026-12-25' },
                    deal,
                }),
            ),
        ).toBeUndefined();
    });
});

/*
 * Встройка из карточки компании: строк лида и сделки нет, детальных
 * ответов под рукой нет — только сводки компании. Присланная фреймом
 * сводка у бэка побеждает, поэтому она обязана собираться ПОВЕРХ сводки
 * компании, а не из одних новых ответов (иначе «Пять К» сжималась бы до
 * «КОНКУРЕНТ: …» на компании, сделках, контакте, заявке и в смартах).
 */
describe('selectCheckPresentationSurvey — встройка без лида и сделки', () => {
    const OLD_XVOST = [
        'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ: Понравилось',
        'ЧТО ПРЕДЛОЖИЛИ: Проф',
        'ДОЛЖНОСТЬ СОБЕСЕДНИКА: Бухгалтер',
        'ПЛАНЫ ПО КОМПАНИИ: Позвонить в марте',
    ].join('\n');
    const OLD_FIVE_K = 'КЛИЕНТ: Нормативка\nКОНКУРЕНТ: Гарант';

    const companyState = (over: {
        committed?: Record<string, CheckPresentationValue>;
        company?: Record<string, unknown>;
    }) =>
        makeState({
            deal: null,
            committed: over.committed ?? REQUIRED_ONLY,
            company: over.company ?? { ID: '5' },
        });

    it('блоки отчёта встают поверх сводки компании: пункт заменяется, прочее остаётся', () => {
        const survey = selectCheckPresentationSurvey(
            companyState({
                company: {
                    ID: '5',
                    [uf('op_presentation_xvost')]: OLD_XVOST,
                },
            }),
        );

        expect(survey?.xvost).toBe(
            [
                'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ: Не хочу — чего не хватило: цены',
                // Пункт прежнего «Хвоста» — тот же пункт отчёта: заменён.
                'КОМПЛЕКТ И ЦЕНА: Базовый, 9 000',
                // Необязательные пункты прошлых отчётов остаются.
                'ДОЛЖНОСТЬ СОБЕСЕДНИКА: Бухгалтер',
                'ПЛАНЫ ПО КОМПАНИИ: Позвонить в марте',
                'РЕАКЦИЯ НА ЦЕНУ: Нормально',
                'КТО И КАК ПРИНИМАЕТ РЕШЕНИЕ: Решает собственник',
                'О ЧЁМ ДОГОВОРИЛИСЬ: Перезвонить через неделю',
            ].join('\n'),
        );
    });

    it('«Пять К» не сжимается до «КОНКУРЕНТ»: прежние блоки на месте', () => {
        const survey = selectCheckPresentationSurvey(
            companyState({
                committed: {
                    ...REQUIRED_ONLY,
                    op_5k_competitor: 'Консультант',
                },
                company: {
                    ID: '5',
                    [uf('op_presentation_5k')]: OLD_FIVE_K,
                },
            }),
        );

        expect(survey?.fiveKSummary).toBe(
            'КЛИЕНТ: Нормативка\nКОНКУРЕНТ: Консультант',
        );
    });

    it('«5К» в этот раз не отвечали — сводку «Пять К» не трогаем', () => {
        const survey = selectCheckPresentationSurvey(
            companyState({
                company: {
                    ID: '5',
                    [uf('op_presentation_5k')]: OLD_FIVE_K,
                },
            }),
        );

        expect(survey).not.toHaveProperty('fiveKSummary');
    });

    it('и сводок компании нет — сводки не шлём: их соберёт сервер', () => {
        const survey = selectCheckPresentationSurvey(companyState({}));

        expect(survey?.talk).toEqual(REQUIRED_ONLY);
        expect(survey).not.toHaveProperty('xvost');
        expect(survey).not.toHaveProperty('fiveKSummary');
    });
});
