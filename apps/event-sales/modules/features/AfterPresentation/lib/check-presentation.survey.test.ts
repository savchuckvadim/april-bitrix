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

/** Все поля анкеты — на лиде и на сделке (как в реестре). */
const SURVEY_FIELDS = fields(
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

/** Состояние с зафиксированным отчётом применимого события. */
const makeState = (over?: {
    committed?: Record<string, CheckPresentationValue>;
    presentationDone?: boolean;
    lead?: Record<string, unknown> | null;
    deal?: Record<string, unknown> | null;
}): RootState =>
    ({
        app: {
            config: { withCheckPresentation: true },
            bitrix: { lead: over?.lead ?? null, deal: over?.deal ?? null },
        },
        portal: {
            portal: {
                lead: { bitrixfields: SURVEY_FIELDS },
                bitrixDeal: { bitrixfields: SURVEY_FIELDS },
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
        // Сводка «Пять К» шлётся и без новых ответов «5К» — из карточки.
        expect(survey?.fiveKSummary).toBe('КОНКУРЕНТ: Консультант');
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
                committed: REQUIRED_ONLY,
                deal: { [uf('op_5k_colleagues')]: 'Бухгалтер Ольга' },
            }),
        );

        expect(survey?.fiveKSummary).toBe('КОЛЛЕГИ: Бухгалтер Ольга');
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
});
