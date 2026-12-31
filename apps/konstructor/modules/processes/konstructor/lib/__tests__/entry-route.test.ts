import { describe, expect, it } from 'vitest';
import { resolveEntryTarget, type EntryInput } from '../entry-route.util';
import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';

const ready: EntryInput = {
    dealId: 129487,
    catalog: 'done',
    snapshot: 'restored',
    portal: 'done',
    hasVariantSmart: true,
    variants: 'done',
    variantsCount: 0,
    autoOpenVariantSmartId: null,
    providers: 'done',
    periods: 'done',
};

describe('resolveEntryTarget', () => {
    it('без каталога — отдельный исход, а не старт', () => {
        expect(resolveEntryTarget({ ...ready, catalog: 'failed' })).toBe(
            'catalog-failed',
        );
        expect(resolveEntryTarget({ ...ready, catalog: 'loading' })).toBe('wait');
    });

    it('сделки нет — сразу старт, слепок не ждём', () => {
        expect(
            resolveEntryTarget({ ...ready, dealId: null, snapshot: 'idle' }),
        ).toBe(ROUTE_KONSTRUCTOR.START);
    });

    it('ждёт слепок, портал и варианты', () => {
        expect(resolveEntryTarget({ ...ready, snapshot: 'loading' })).toBe('wait');
        expect(resolveEntryTarget({ ...ready, portal: 'idle' })).toBe('wait');
        expect(resolveEntryTarget({ ...ready, variants: 'loading' })).toBe(
            'wait',
        );
    });

    it('варианты есть, однозначного нет — выбор варианта', () => {
        expect(resolveEntryTarget({ ...ready, variantsCount: 2 })).toBe(
            ROUTE_KONSTRUCTOR.VARIANTS,
        );
    });

    it('вариант совпал со слепком сделки — сразу хаб документов', () => {
        expect(
            resolveEntryTarget({
                ...ready,
                variantsCount: 2,
                autoOpenVariantSmartId: 11,
            }),
        ).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
        expect(
            resolveEntryTarget({
                ...ready,
                variantsCount: 1,
                autoOpenVariantSmartId: 11,
            }),
        ).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
    });

    it('варианты есть, а поставщики (налог в ценах) ещё грузятся — ждём', () => {
        expect(
            resolveEntryTarget({ ...ready, variantsCount: 1, providers: 'loading' }),
        ).toBe('wait');
    });

    it('варианты есть, а периоды отдела сервиса ещё грузятся — ждём; список не прочитался — вход открыт', () => {
        const input = { ...ready, variantsCount: 1, autoOpenVariantSmartId: 11 };

        expect(resolveEntryTarget({ ...input, periods: 'loading' })).toBe('wait');
        expect(resolveEntryTarget({ ...input, periods: 'failed' })).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
        // «Обновить» при недоступном портале: список периодов никто не запросит
        expect(resolveEntryTarget({ ...input, portal: 'failed', periods: 'idle' })).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
        // без вариантов делить между периодами нечего
        expect(resolveEntryTarget({ ...ready, periods: 'loading' })).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
    });

    it('поставщики не загрузились — вход не блокируется', () => {
        expect(
            resolveEntryTarget({
                ...ready,
                variantsCount: 1,
                providers: 'failed',
                autoOpenVariantSmartId: 11,
            }),
        ).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
    });

    it('без вариантов поставщиков не ждём', () => {
        expect(resolveEntryTarget({ ...ready, providers: 'loading' })).toBe(
            ROUTE_KONSTRUCTOR.DOCUMENT,
        );
    });

    it('слепок не восстановлен — автооткрытие не срабатывает, выбор варианта', () => {
        expect(
            resolveEntryTarget({
                ...ready,
                snapshot: 'none',
                variantsCount: 1,
                autoOpenVariantSmartId: 11,
            }),
        ).toBe(ROUTE_KONSTRUCTOR.VARIANTS);
    });

    it('слепок восстановлен, вариантов нет — хаб документов', () => {
        expect(resolveEntryTarget(ready)).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
    });

    it('слепка нет — старт', () => {
        expect(resolveEntryTarget({ ...ready, snapshot: 'none' })).toBe(
            ROUTE_KONSTRUCTOR.START,
        );
        expect(resolveEntryTarget({ ...ready, snapshot: 'error' })).toBe(
            ROUTE_KONSTRUCTOR.START,
        );
    });

    it('смарта вариантов нет или портал упал — варианты не ждём', () => {
        expect(
            resolveEntryTarget({
                ...ready,
                hasVariantSmart: false,
                variants: 'idle',
            }),
        ).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
        expect(
            resolveEntryTarget({
                ...ready,
                portal: 'failed',
                hasVariantSmart: false,
                variants: 'idle',
            }),
        ).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
    });

    it('список вариантов не загрузился — вход не блокируется', () => {
        expect(
            resolveEntryTarget({ ...ready, variants: 'failed', variantsCount: 0 }),
        ).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
    });
});
