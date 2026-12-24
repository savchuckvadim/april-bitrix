import { describe, expect, it } from 'vitest';
import { applyAction, clearFilling, defaultComposition } from '@/modules/entities/composition';
import { regionsCatalog } from '../__fixtures__/regions-catalog';
import { canRestoreFilling } from '../clear-filling.util';

/** «Вернуть» доступно, пока в строке лежит состав, который записала очистка */
const complect = regionsCatalog.complects.byCode['classic']!;
const ctx = { catalog: regionsCatalog, complect, regionCode: 'stv' };
const before = { ...defaultComposition(complect), infoblocks: ['rus', 'reg', 'la'], regions: ['stv', 'msk'] };
const after = clearFilling(before, ctx);

describe('canRestoreFilling', () => {
    it('сразу после очистки вернуть можно', () => {
        expect(after).not.toBe(before);
        expect(canRestoreFilling({ before, after }, after)).toBe(true);
    });

    it('после следующего действия менеджера возврата нет', () => {
        const next = applyAction(after, { kind: 'toggleInfoblock', code: 'la', checked: true }, ctx).composition;
        expect(canRestoreFilling({ before, after }, next)).toBe(false);
    });

    it('очистки не было или строка без состава', () => {
        expect(canRestoreFilling(null, after)).toBe(false);
        expect(canRestoreFilling({ before, after }, null)).toBe(false);
    });
});
