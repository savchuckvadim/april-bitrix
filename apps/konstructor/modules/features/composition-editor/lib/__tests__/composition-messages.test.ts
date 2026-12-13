import { describe, expect, it } from 'vitest';
import {
    defaultComposition,
    validateComposition,
    violation,
    WEIGHT_MISMATCH_CODE,
    type Composition,
    type CompositionCtx,
} from '@/modules/entities/composition';
import { groupCompositionMessages, hideUniversalWeightMismatch } from '../composition-messages.util';
import { describeUniversalHint } from '../universal-hint.util';
import { regionsCatalog } from '../__fixtures__/regions-catalog';

const weightMismatch = violation(WEIGHT_MISMATCH_CODE, 'Неправильный вес комплекта: 2 вместо 1', 'warning');
const otherWarning = violation('academy/term', 'Академия не подходит под срок', 'warning');
const otherError = violation('star/required', 'СТАР обязателен');
const codes = (items: { code: string }[]) => items.map(item => item.code);

describe('строка веса при плашке Универсала', () => {
    it('плашки нет — нарушения как есть', () => {
        const violations = [weightMismatch, otherWarning, otherError];
        expect(hideUniversalWeightMismatch(violations, false)).toBe(violations);
    });

    it('плашка видна — строка веса уходит, остальные остаются по порядку', () => {
        const shown = hideUniversalWeightMismatch([otherError, weightMismatch, otherWarning], true);
        expect(codes(shown)).toEqual(['star/required', 'academy/term']);
    });

    it('плашка видна, а строки веса нет — ничего не теряется', () => {
        expect(codes(hideUniversalWeightMismatch([otherWarning, otherError], true))).toEqual([
            'academy/term',
            'star/required',
        ]);
    });

    it('на живом составе Универсала плашка и строка веса появляются вместе, после фильтра строки нет', () => {
        // Классик весит 1; rus 0.5 + Москва 1 + Ставрополь 0.5 = 2
        const ctx: CompositionCtx = {
            complect: regionsCatalog.complects.byCode['classic']!,
            catalog: regionsCatalog,
            regionCode: 'stv',
        };
        const composition: Composition = {
            ...defaultComposition(ctx.complect),
            infoblocks: ['rus', 'reg'],
            regions: ['msk', 'stv'],
        };
        const violations = validateComposition(composition, ctx);
        const hint = describeUniversalHint(composition, ctx);

        expect(hint).not.toBeNull();
        expect(codes(violations)).toContain(WEIGHT_MISMATCH_CODE);
        expect(codes(hideUniversalWeightMismatch(violations, Boolean(hint)))).not.toContain(
            WEIGHT_MISMATCH_CODE,
        );
    });
});

describe('группы сообщений', () => {
    it('красные — отказ действия и ошибки состава, жёлтые — подсветка, синие — автоправки', () => {
        const blocked = violation('lt/limit', 'Лимит пакетов LT');
        const groups = groupCompositionMessages({
            violations: [otherWarning, otherError],
            blocked: [blocked],
            autoFixes: ['Добавлен блок «Регион»'],
        });
        expect(codes(groups.errors)).toEqual(['lt/limit', 'star/required']);
        expect(codes(groups.warnings)).toEqual(['academy/term']);
        expect(groups.autoFixes).toEqual(['Добавлен блок «Регион»']);
        expect(groups.empty).toBe(false);
    });

    it('сказать нечего — пусто', () => {
        expect(groupCompositionMessages({ violations: [], blocked: [], autoFixes: [] }).empty).toBe(true);
    });
});
