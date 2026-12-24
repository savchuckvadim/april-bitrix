import { describe, expect, it } from 'vitest';
import { createSet, type RowSet } from '@/modules/entities/row-set';
import {
    alternativeSetTitle,
    choiceKeyOf,
    effectiveChoice,
    hasSetsToChoose,
    invoiceSetTitle,
    isSelectableSet,
    initialSetsChoice,
    isNothingChosen,
    issuedSetsSelection,
    selectedAlternatives,
    toggleAlternative,
    toggleGeneral,
} from '../invoice-sets-choice.util';

// у набора есть строка: пустые наборы для сравнения в выборе недоступны
const alt = (id: string): RowSet => ({ ...createSet(id, 'alternative'), rows: [{ key: id } as RowSet['rows'][number]] });
const alternative = [alt('a1'), alt('a2'), alt('a3')];

describe('отметки наборов', () => {
    it('по умолчанию отмечен только основной блок', () => {
        const choice = initialSetsChoice();
        expect(choice).toEqual({ includeGeneral: true, alternativeIds: [] });
        expect(isNothingChosen(choice, alternative)).toBe(false);
    });

    it('снять основной и ничего не отметить: выставлять нечего', () => {
        expect(isNothingChosen(toggleGeneral(initialSetsChoice()), alternative)).toBe(true);
    });

    it('наборов для сравнения нет: выбора нет, счёт идёт по основному блоку, что бы ни было снято', () => {
        const empty = [createSet('a1', 'alternative')];
        expect(hasSetsToChoose([])).toBe(false);
        expect(hasSetsToChoose(empty)).toBe(false);
        expect(effectiveChoice(toggleGeneral(initialSetsChoice()), empty)).toEqual(initialSetsChoice());
    });

    it('наборы для сравнения есть: действует выбор менеджера', () => {
        const choice = toggleAlternative(toggleGeneral(initialSetsChoice()), 'a2');
        expect(hasSetsToChoose(alternative)).toBe(true);
        expect(effectiveChoice(choice, alternative)).toBe(choice);
    });

    it('набор для сравнения отмечается и снимается', () => {
        const on = toggleAlternative(initialSetsChoice(), 'a2');
        expect(selectedAlternatives(on, alternative).map(set => set.id)).toEqual(['a2']);
        expect(selectedAlternatives(toggleAlternative(on, 'a2'), alternative)).toEqual([]);
    });

    it('набор, удалённый из сборки, не считается отмеченным', () => {
        const choice = toggleAlternative(toggleGeneral(initialSetsChoice()), 'gone');
        expect(isNothingChosen(choice, alternative)).toBe(true);
    });

    it('для журнала счетов номера наборов считаются по полной сборке', () => {
        const choice = toggleAlternative(toggleAlternative(initialSetsChoice(), 'a3'), 'a1');
        expect(issuedSetsSelection(choice, alternative)).toEqual({ includeGeneral: true, alternativeIndexes: [0, 2] });
    });

    it('пустой набор для сравнения выставить нельзя, даже если он был отмечен', () => {
        const withEmpty = [alt('a1'), { ...alt('a2'), rows: [] }];
        expect(isSelectableSet(withEmpty[1]!)).toBe(false);
        const choice = toggleAlternative(toggleGeneral(initialSetsChoice()), 'a2');
        expect(isNothingChosen(choice, withEmpty)).toBe(true);
        expect(issuedSetsSelection(choice, withEmpty).alternativeIndexes).toEqual([]);
    });

    it('одна функция называет набор и для выбора, и для списка прежних счетов', () => {
        expect(alternativeSetTitle(1)).toBe('Набор 2 для сравнения');
        expect(invoiceSetTitle({ setKind: 'general', setIndex: null })).toBe('Основной блок');
        expect(invoiceSetTitle({ setKind: 'alternative', setIndex: 1 })).toBe('Набор 2 для сравнения');
    });
});

describe('ключ действующего выбора', () => {
    const choice = toggleAlternative(initialSetsChoice(), 'a2');

    it('прежний, пока счета выходят по тем же наборам', () => {
        expect(choiceKeyOf(choice, alternative)).toBe(choiceKeyOf({ ...choice }, [...alternative]));
    });

    it('меняется, когда отмеченный набор удалили', () => {
        const rest = alternative.filter(set => set.id !== 'a2');
        expect(choiceKeyOf(choice, rest)).not.toBe(choiceKeyOf(choice, alternative));
    });

    it('меняется, когда набор сдвинулся: в журнале счетов наборы различаются по номеру', () => {
        expect(choiceKeyOf(choice, alternative.slice(1))).not.toBe(choiceKeyOf(choice, alternative));
    });
});
