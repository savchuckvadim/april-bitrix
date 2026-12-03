import { describe, expect, it } from 'vitest';
import { PRESENTATION_REPORT_TEMPLATES } from '@workspace/event-sales-flow';
import { CheckPresentationFieldType } from '../type/check-presentation-type';
import { checkPresentationData } from './check-presentation';

/**
 * Состав отчёта о презентации (02.12.2026): восемь пунктов клиента в
 * порядке набора бэка и плановая дата покупки — больше ничего.
 */
const byOrder = [...checkPresentationData].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0),
);

describe('отчёт о презентации: состав и порядок', () => {
    it('восемь пунктов клиента по порядку, затем плановая дата покупки', () => {
        expect(byOrder.map(item => item.code)).toEqual([
            'op_pres_interlocutor_post',
            'op_5k_competitor',
            'op_xvost_desire',
            'op_xvost_offered',
            'op_xvost_price_reaction',
            'op_xvost_decision_process',
            'op_xvost_decision_way',
            'op_pres_company_plan',
            'op_sale_date_prognoz',
        ]);
    });

    it('заголовки и подвопросы — из набора бэка, без копий', () => {
        PRESENTATION_REPORT_TEMPLATES.forEach((template, index) => {
            const item = byOrder[index];
            expect(item?.title).toBe(template.title);
            expect(item?.questions).toEqual(template.questions);
        });
        expect(byOrder[byOrder.length - 1]?.title).toBe(
            'Плановая дата покупки',
        );
    });

    it('вопросы пункта — плейсхолдер его одного поля, построчно, без номеров', () => {
        PRESENTATION_REPORT_TEMPLATES.forEach((template, index) => {
            expect(byOrder[index]?.placeholder).toBe(
                template.questions.join('\n'),
            );
        });
        const competitor = checkPresentationData.find(
            item => item.code === 'op_5k_competitor',
        );
        expect(competitor?.placeholder).toBe(
            [
                'С какой системой работает сейчас',
                'До какого срока действует договор с другой СПС',
                'Сколько платят',
            ].join('\n'),
        );
    });

    it('прогноза по компании, возражений и прежних блоков «5К» в форме нет', () => {
        const codes = checkPresentationData.map(item => item.code);

        for (const gone of [
            'op_objection_reason',
            'op_5k_client',
            'op_5k_company',
            'op_5k_colleagues',
            'op_5k_criteria',
        ]) {
            expect(codes).not.toContain(gone);
        }
    });

    it('«Желание» — переключатель, дата — дата, остальное — текст', () => {
        const typeOf = (code: string) =>
            checkPresentationData.find(item => item.code === code)?.type;

        expect(typeOf('op_xvost_desire')).toBe(
            CheckPresentationFieldType.DESIRE,
        );
        expect(typeOf('op_sale_date_prognoz')).toBe(
            CheckPresentationFieldType.DATE,
        );
        expect(typeOf('op_pres_company_plan')).toBe(
            CheckPresentationFieldType.STRING,
        );
    });
});

describe('отчёт о презентации: обязательность (решение владельца 02.12)', () => {
    it('обязательны пять бывших пунктов «Хвоста»', () => {
        expect(
            checkPresentationData
                .filter(item => item.required)
                .map(item => item.code),
        ).toEqual([
            'op_xvost_desire',
            'op_xvost_offered',
            'op_xvost_price_reaction',
            'op_xvost_decision_process',
            'op_xvost_decision_way',
        ]);
    });

    it('должность, система клиента, планы и дата покупки — необязательны', () => {
        const optional = checkPresentationData
            .filter(item => !item.required)
            .map(item => item.code);

        expect(optional).toEqual([
            'op_pres_interlocutor_post',
            'op_5k_competitor',
            'op_pres_company_plan',
            'op_sale_date_prognoz',
        ]);
    });
});
