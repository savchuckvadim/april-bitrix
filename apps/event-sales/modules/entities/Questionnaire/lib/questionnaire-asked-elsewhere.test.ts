import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { FALLBACK_CATALOG } from '../data/fallback-catalog';
import { selectQuestionnaireDefs } from '../model/selectors';
import type { QuestionnaireAskedElsewhere } from '../model/questionnaire.type';
import {
    isSameAskedElsewhere,
    withoutAskedElsewhere,
} from './questionnaire-asked-elsewhere';

/**
 * Отчёт о презентации спрашивает плановую дату покупки — чек-лист «Клиент
 * на решении» не должен спрашивать её второй раз за тот же отчёт.
 */
const codesOf = (defs: typeof FALLBACK_CATALOG, code: string): string[] =>
    defs
        .find(def => def.code === code)
        ?.items.map(item => item.legacyFieldCode ?? item.code) ?? [];

const SALE_DATE = 'op_sale_date_prognoz';

const ASKED: QuestionnaireAskedElsewhere = { asked: [SALE_DATE], answered: [] };

describe('withoutAskedElsewhere', () => {
    it('«Клиент на решении» не спрашивает плановую дату покупки второй раз', () => {
        const defs = withoutAskedElsewhere(FALLBACK_CATALOG, ASKED);

        expect(codesOf(defs, 'decision')).toEqual([
            'op_offer_date',
            'op_contract_date',
            'op_invoice_date',
            'op_xvost_decision_call_date',
        ]);
        // Дата звонка по решению отчётом не спрашивается — остаётся.
        expect(codesOf(FALLBACK_CATALOG, 'decision')).toContain(SALE_DATE);
    });

    it('другая форма ничего не спрашивает — состав тот же, объекты те же', () => {
        const defs = withoutAskedElsewhere(FALLBACK_CATALOG, {
            asked: [],
            answered: [],
        });

        expect(defs).toBe(FALLBACK_CATALOG);
    });

    it('анкета без таких вопросов возвращается тем же объектом', () => {
        const defs = withoutAskedElsewhere(FALLBACK_CATALOG, ASKED);
        const sale = (list: typeof FALLBACK_CATALOG) =>
            list.find(def => def.code === 'sale');

        expect(sale(defs)).toBe(sale(FALLBACK_CATALOG));
    });

    /*
     * Пустой ответ формы не имеет права отменить требование анкеты:
     * обязательный вопрос прячется, только когда форма на него ответила.
     */
    it('обязательный вопрос прячется, только если форма уже ответила', () => {
        const required = FALLBACK_CATALOG.map(def =>
            def.code === 'decision'
                ? {
                      ...def,
                      items: def.items.map(item =>
                          item.legacyFieldCode === SALE_DATE
                              ? { ...item, isRequired: true }
                              : item,
                      ),
                  }
                : def,
        );

        expect(
            codesOf(withoutAskedElsewhere(required, ASKED), 'decision'),
        ).toContain(SALE_DATE);
        expect(
            codesOf(
                withoutAskedElsewhere(required, {
                    asked: [SALE_DATE],
                    answered: [SALE_DATE],
                }),
                'decision',
            ),
        ).not.toContain(SALE_DATE);
    });

    it('сравнение наборов — по составу', () => {
        expect(isSameAskedElsewhere(ASKED, { ...ASKED })).toBe(true);
        expect(
            isSameAskedElsewhere(ASKED, {
                asked: [SALE_DATE],
                answered: [SALE_DATE],
            }),
        ).toBe(false);
    });
});

describe('selectQuestionnaireDefs × отчёт о презентации', () => {
    const stateWith = (askedElsewhere?: QuestionnaireAskedElsewhere) =>
        ({
            questionnaireCatalog: {
                defs: FALLBACK_CATALOG,
                source: 'fallback',
                askedElsewhere,
            },
        }) as unknown as RootState;

    it('действующий состав анкет — без вопросов, заданных отчётом', () => {
        expect(
            codesOf(selectQuestionnaireDefs(stateWith(ASKED)), 'reportRefine'),
        ).not.toContain(SALE_DATE);
    });

    it('частичный срез стора без поля — состав прежний', () => {
        expect(selectQuestionnaireDefs(stateWith())).toBe(FALLBACK_CATALOG);
    });
});
