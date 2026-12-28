import { describe, expect, it } from 'vitest';
import type { BuildError } from '@/modules/entities/row-set';
import { FLOW_STEPS, ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';
import { stepsLockedByErrors } from '../locked-steps.util';

/** «Не пропускать»: закрыто только то, что впереди, и только из-за своих ошибок. */
const { PARAMS, COMPLECT, PRICES, DOCUMENT } = ROUTE_KONSTRUCTOR;

const errorOf = (patch: Partial<BuildError> = {}): BuildError => ({
    id: 'main:weight/mismatch',
    rowKey: 'main',
    code: 'weight/mismatch',
    group: 'filling',
    message: 'Неправильный вес комплекта: 5 вместо 6',
    place: null,
    isMainRow: true,
    fixedOn: 'complect',
    closesSteps: true,
    ...patch,
});
const comparison = errorOf({
    id: 'alt:weight/mismatch',
    rowKey: 'alt',
    place: 'Набор 1',
    isMainRow: false,
    fixedOn: 'prices',
});
const academy = errorOf({ id: 'main:academy/term-mismatch', code: 'academy/term-mismatch', fixedOn: 'prices' });
const lockedOn = (errors: BuildError[], current: Parameters<typeof stepsLockedByErrors>[1]) =>
    stepsLockedByErrors(errors, current, FLOW_STEPS);

describe('шаги, закрытые ошибками', () => {
    it('ошибок нет или они шаги не закрывают — всё открыто', () => {
        expect(lockedOn([], COMPLECT)).toEqual([]);
        expect(lockedOn([errorOf({ closesSteps: false })], COMPLECT)).toEqual([]);
    });

    it('ошибка главного товара: с «Комплекта» дальше нельзя', () => {
        expect(lockedOn([errorOf()], COMPLECT)).toEqual([PRICES, DOCUMENT]);
    });

    it('с «Параметров» на «Комплект» можно всегда: ошибку исправляют там', () => {
        expect(lockedOn([errorOf()], PARAMS)).toEqual([PRICES, DOCUMENT]);
    });

    it('ошибка в наборе для сравнения: на «Цены» пускает, на «Документ» нет', () => {
        expect(lockedOn([comparison], COMPLECT)).toEqual([DOCUMENT]);
        expect(lockedOn([comparison], PRICES)).toEqual([DOCUMENT]);
    });

    it('академия главного товара не под срок: её меняют на «Ценах», туда пускает', () => {
        expect(lockedOn([academy], COMPLECT)).toEqual([DOCUMENT]);
        expect(lockedOn([academy, errorOf()], COMPLECT)).toEqual([PRICES, DOCUMENT]);
    });

    it('назад можно всегда: на «Документе» закрывать нечего', () => {
        expect(lockedOn([errorOf(), comparison], DOCUMENT)).toEqual([]);
        expect(lockedOn([errorOf()], PRICES)).toEqual([DOCUMENT]);
    });

    it('вне шагов (старт, настройки) замков нет', () => {
        expect(lockedOn([errorOf()], null)).toEqual([]);
    });
});
