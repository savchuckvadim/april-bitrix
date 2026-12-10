import { toggleObjection } from '@/modules/entities/EventReport/lib/objection';

/** Поле возражений: у него исключающий вариант «Нет возражений». */
export const OBJECTION_FIELD_CODE = 'op_objection_reason';

/**
 * Переключение пункта множественного справочника чек-листа. Общее для
 * чипов и выпадающего списка: у возражений «Нет возражений» снимает
 * остальные (правило живёт в сущности отчёта), у прочих — обычный toggle.
 */
export const toggleChecklistMulti = (
    fieldCode: string,
    selected: readonly string[],
    code: string,
): string[] => {
    if (fieldCode === OBJECTION_FIELD_CODE) {
        return toggleObjection(selected, code);
    }
    return selected.includes(code)
        ? selected.filter(item => item !== code)
        : [...selected, code];
};
