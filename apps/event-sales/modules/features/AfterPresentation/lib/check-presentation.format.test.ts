import { describe, expect, it } from 'vitest';
import { checkPresentationData } from '../data/check-presentation';
import { buildCheckPresentationCommentPretty } from './check-presentation.format';

/**
 * Текст отчёта о презентации для комментария события: его читают «ОП
 * История», KPI и описание задачи, в том числе когда менеджер не написал
 * комментария (под отчётом он необязателен).
 */
describe('текст отчёта о презентации в комментарии', () => {
    it('заголовок и «Пункт: ответ» в порядке формы, только заполненное', () => {
        const text = buildCheckPresentationCommentPretty(checkPresentationData, {
            op_xvost_decision_way: 'Созвон в пятницу',
            op_xvost_desire: 'Хочу — что понравилось: поиск',
            op_pres_interlocutor_post: 'Главный бухгалтер',
            op_pres_company_plan: '   ',
            op_sale_date_prognoz: '2026-12-25',
        });

        expect(text.split('\n')).toEqual([
            '— Отчёт о презентации —',
            'ДОЛЖНОСТЬ СОБЕСЕДНИКА: Главный бухгалтер',
            'ЖЕЛАНИЕ РАБОТАТЬ С ГАРАНТОМ: Хочу — что понравилось: поиск',
            'О ЧЁМ ДОГОВОРИЛИСЬ: Созвон в пятницу',
            expect.stringMatching(/^Плановая дата покупки: .*2026/),
        ]);
    });

    it('ответов нет — текста нет, а не одинокий заголовок', () => {
        expect(buildCheckPresentationCommentPretty(checkPresentationData, {})).toBe(
            '',
        );
    });
});
