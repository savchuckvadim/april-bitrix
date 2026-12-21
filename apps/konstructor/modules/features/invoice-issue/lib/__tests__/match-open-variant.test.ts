import { describe, expect, it } from 'vitest';
import { createSet } from '@/modules/entities/row-set';
import { findMatchingVariant, liveDiffersFromRecord } from '../match-open-variant.util';

const build = (regionCode: string | null) => ({
    regionCode,
    general: createSet('general', 'general'),
    alternative: [],
});

describe('findMatchingVariant', () => {
    it('находит незавершённый вариант, равный живой сборке', () => {
        const candidates = [
            { variantSmartId: 1, build: build('msk'), isFinal: false },
            { variantSmartId: 2, build: build('stv'), isFinal: false },
        ];
        expect(findMatchingVariant(candidates, build('stv'))).toBe(2);
    });

    it('два одинаковых незавершённых варианта: привязывать нельзя, сборка станет новым вариантом', () => {
        const candidates = [
            { variantSmartId: 1, build: build('stv'), isFinal: false },
            { variantSmartId: 2, build: build('stv'), isFinal: false },
        ];
        expect(findMatchingVariant(candidates, build('stv'))).toBeNull();
    });

    it('итоговый вариант и не разобравшаяся запись не подходят', () => {
        const candidates = [
            { variantSmartId: 1, build: build('stv'), isFinal: true },
            { variantSmartId: 2, build: null, isFinal: false },
        ];
        expect(findMatchingVariant(candidates, build('stv'))).toBeNull();
    });
});

describe('liveDiffersFromRecord', () => {
    it('сборка разошлась с записью варианта: нужен слепок', () => {
        expect(liveDiffersFromRecord(build('msk'), build('stv'))).toBe(true);
        expect(liveDiffersFromRecord(build('stv'), build('stv'))).toBe(false);
    });

    it('запись не разбирается: расхождения нет', () => {
        expect(liveDiffersFromRecord(null, build('stv'))).toBe(false);
    });
});
