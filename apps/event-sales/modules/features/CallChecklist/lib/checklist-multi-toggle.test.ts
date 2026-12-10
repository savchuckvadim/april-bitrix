import { describe, expect, it } from 'vitest';
import { OBJECTION_NONE_CODE } from '@/modules/entities/EventReport/lib/objection';
import {
    OBJECTION_FIELD_CODE,
    toggleChecklistMulti,
} from './checklist-multi-toggle';

describe('переключение множественного справочника чек-листа', () => {
    it('обычное поле (причина доработки) — добавить и снять', () => {
        expect(toggleChecklistMulti('op_refined_reason', ['a'], 'b')).toEqual([
            'a',
            'b',
        ]);
        expect(toggleChecklistMulti('op_refined_reason', ['a', 'b'], 'a')).toEqual(
            ['b'],
        );
    });

    it('возражения — «Нет возражений» снимает остальные', () => {
        expect(
            toggleChecklistMulti(OBJECTION_FIELD_CODE, ['price'], OBJECTION_NONE_CODE),
        ).toEqual([OBJECTION_NONE_CODE]);
    });

    it('возражения — выбор пункта снимает «Нет возражений»', () => {
        expect(
            toggleChecklistMulti(OBJECTION_FIELD_CODE, [OBJECTION_NONE_CODE], 'price'),
        ).toEqual(['price']);
    });
});
