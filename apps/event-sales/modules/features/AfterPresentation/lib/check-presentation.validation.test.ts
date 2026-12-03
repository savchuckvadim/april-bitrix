import { describe, expect, it } from 'vitest';
import { checkPresentationData } from '../data/check-presentation';
import {
    CheckPresentationFieldType,
    type CheckPresentationItem,
} from '../type/check-presentation-type';
import {
    getMissingRequiredIds,
    isAnswerFilled,
} from './check-presentation.validation';

const item = (
    over: Partial<CheckPresentationItem> & { id: string },
): CheckPresentationItem => ({
    type: CheckPresentationFieldType.STRING,
    code: over.id,
    title: over.id,
    placeholder: '',
    required: true,
    ...over,
});

describe('опросник: типы пунктов', () => {
    it('необязательный пункт без ответа не блокирует', () => {
        const optional = item({ id: 'optional', required: false });
        expect(getMissingRequiredIds([optional], {})).toEqual([]);
    });

    it('текст из пробелов не заполнен', () => {
        const text = item({ id: 'xo_impression' });
        expect(isAnswerFilled(text, '   ')).toBe(false);
        expect(isAnswerFilled(text, 'нормально')).toBe(true);
    });

    it('дата обязательна, пока пуста', () => {
        const date = item({
            id: 'op_manager_approach_date',
            type: CheckPresentationFieldType.DATE,
        });
        expect(getMissingRequiredIds([date], {})).toEqual([
            'op_manager_approach_date',
        ]);
        expect(
            getMissingRequiredIds([date], {
                op_manager_approach_date: '2026-08-26',
            }),
        ).toEqual([]);
    });
});

describe('отчёт о презентации: обязательные пункты', () => {
    const FILLED = {
        op_xvost_desire: 'Хочу — что понравилось: поиск',
        op_xvost_offered: 'Проф, 15 000',
        op_xvost_price_reaction: 'Дорого',
        op_xvost_decision_process: 'Решает директор',
        op_xvost_decision_way: 'Созвон в пятницу',
    };

    it('пустая форма — не хватает ровно пяти пунктов', () => {
        expect(getMissingRequiredIds(checkPresentationData, {})).toEqual(
            Object.keys(FILLED),
        );
    });

    it('пять пунктов заполнены — должность, система и планы не требуются', () => {
        expect(getMissingRequiredIds(checkPresentationData, FILLED)).toEqual(
            [],
        );
    });

    it('«Желание» без выбора (старый текст) не закрывает пункт', () => {
        expect(
            getMissingRequiredIds(checkPresentationData, {
                ...FILLED,
                op_xvost_desire: 'Первое впечатление хорошее',
            }),
        ).toEqual(['op_xvost_desire']);
    });

    it('в причину набрали «Хочу», выбор не сделан — пункт не закрыт', () => {
        // Значение поля — «Хочу» (причина без выбора идёт как есть), и
        // разбор значения принял бы его за выбор. Решает черновик формы.
        const answers = { ...FILLED, op_xvost_desire: 'Хочу' };

        expect(
            getMissingRequiredIds(checkPresentationData, answers, {
                op_xvost_desire: { choice: null, reason: 'Хочу' },
            }),
        ).toEqual(['op_xvost_desire']);
        expect(
            getMissingRequiredIds(checkPresentationData, answers, {
                op_xvost_desire: { choice: 'want', reason: '' },
            }),
        ).toEqual([]);
    });
});
