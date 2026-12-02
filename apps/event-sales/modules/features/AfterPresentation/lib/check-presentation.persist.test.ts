import { describe, expect, it } from 'vitest';
import {
    buildPortalFieldPayload,
    toPortalValue,
    translateSurveyCodes,
} from './check-presentation.persist';
import { CheckPresentationFieldType } from '../type/check-presentation-type';

describe('buildPortalFieldPayload', () => {
    it('пишет только под существующие в слепке поля', () => {
        const payload = buildPortalFieldPayload({
            answers: { known: 'да', unknown: 'нет', flag: true },
            resolveKey: code =>
                code === 'known' || code === 'flag' ? `UF_CRM_${code}` : null,
        });
        expect(payload).toEqual({ UF_CRM_known: 'да', UF_CRM_flag: 'Y' });
    });

    it('даты нормализуются по типу вопроса', () => {
        const payload = buildPortalFieldPayload({
            answers: {
                op_manager_approach_date: '2026-08-26',
                op_presentation_xvost: '2026-08-26',
            },
            resolveKey: code => `UF_CRM_${code}`,
            typeByCode: {
                op_manager_approach_date: CheckPresentationFieldType.DATE,
                op_presentation_xvost: CheckPresentationFieldType.STRING,
            },
        });
        expect(payload).toEqual({
            UF_CRM_op_manager_approach_date: '26.08.2026',
            UF_CRM_op_presentation_xvost: '2026-08-26',
        });
    });
});

describe('toPortalValue', () => {
    it('булево — Y/N, массив без справочника пропускается, пустое — null', () => {
        expect(toPortalValue(false)).toBe('N');
        expect(toPortalValue(['a'])).toBeNull();
        expect(toPortalValue(' текст ')).toBe('текст');
        expect(toPortalValue('')).toBeNull();
    });

    /*
     * Множественный справочник (возражения, 02.09): опросник держит КОДЫ
     * вариантов, в портал уезжают id СПРАВОЧНИКА НОСИТЕЛЯ — у сделки и
     * компании они разные. Код без пары выпадает, ни одного — null.
     */
    it('массив кодов → id справочника носителя, чужие коды выпадают', () => {
        const options = [
            { code: 'nomoney', bitrixId: 101 },
            { code: 'lpr', bitrixId: 102 },
        ];

        expect(
            toPortalValue(['lpr', 'nomoney'], undefined, undefined, options),
        ).toEqual(['102', '101']);
        expect(
            toPortalValue(['unknown'], undefined, undefined, options),
        ).toBeNull();
        expect(toPortalValue([], undefined, undefined, options)).toBeNull();
    });

    it('дата уходит каноном портала, а не строкой браузера', () => {
        expect(
            toPortalValue('2026-08-26', CheckPresentationFieldType.DATE),
        ).toBe('26.08.2026');
        // Уже в формате портала — не ломаем.
        expect(
            toPortalValue('26.08.2026', CheckPresentationFieldType.DATE),
        ).toBe('26.08.2026');
    });

    it('неразбираемая дата не пишется сырой строкой', () => {
        expect(
            toPortalValue('на неделе', CheckPresentationFieldType.DATE),
        ).toBeNull();
    });

    it('строковый ответ форматом даты не трогается', () => {
        expect(
            toPortalValue('2026-08-26', CheckPresentationFieldType.STRING),
        ).toBe('2026-08-26');
    });
});

describe('translateSurveyCodes', () => {
    it('перевод стал тождественным: код вопроса и есть код поля', () => {
        // Раньше здесь жила таблица xo_* → op_talk_*: вопросы были заведены
        // под кодами опросника, которых нет ни в одном реестре, и ответы
        // «Разговора» не писались никуда (todo3108 №1). С переделки
        // 01.09.2026 коды у вопроса и поля общие, переводить нечего.
        expect(
            translateSurveyCodes({
                op_xvost_desire: 'встретили хорошо',
                op_5k_client: 'хочет замену',
            }),
        ).toEqual({
            op_xvost_desire: 'встретили хорошо',
            op_5k_client: 'хочет замену',
        });
    });

    it('ответы резолвятся фрейм-записью в поля реестра', () => {
        const payload = buildPortalFieldPayload({
            answers: translateSurveyCodes({ op_xvost_desire: 'слушали' }),
            resolveKey: code =>
                code === 'op_xvost_desire' ? 'UF_CRM_OP_XVOST_DESIRE' : null,
        });
        expect(payload).toEqual({ UF_CRM_OP_XVOST_DESIRE: 'слушали' });
    });

    /*
     * Два новых поля отчёта ставятся на порталы отдельно, портал за
     * порталом: поля нет в слепке — пункт молчит, остальное пишется.
     */
    it('нового поля нет на портале — пункт молчит, остальное пишется', () => {
        const payload = buildPortalFieldPayload({
            answers: {
                op_pres_interlocutor_post: 'Главный бухгалтер',
                op_pres_company_plan: 'Отправить КП',
                op_xvost_offered: 'Проф',
            },
            resolveKey: code =>
                code === 'op_xvost_offered' ? 'UF_CRM_OP_XVOST_OFFERED' : null,
        });
        expect(payload).toEqual({ UF_CRM_OP_XVOST_OFFERED: 'Проф' });
    });
});
