import { describe, expect, it } from 'vitest';
import { catalogFromInitV2, type InitV2Data } from '@/modules/entities/catalog';
import liveInit from '@/modules/entities/catalog/lib/__fixtures__/init-v2.live.json';
import { defaultComposition } from '@/modules/entities/composition';
import { freeLtNote } from '../free-lt-note.util';

const catalog = catalogFromInitV2(liveInit as unknown as InitV2Data);

describe('freeLtNote', () => {
    it('комплект с бесплатным LT: строка с названием пакета и сервисами', () => {
        const composition = defaultComposition(catalog.complects.byCode['office']!);
        const note = freeLtNote(composition, catalog, false);
        expect(note).toMatch(/^Входит бесплатно: .+ \(.+\)$/);
    });

    it('наполнения нет или сервисов LT нет: строки нет', () => {
        expect(freeLtNote(undefined, catalog, false)).toBeNull();
        const empty = { ...defaultComposition(catalog.complects.byCode['office']!), lt: [] };
        expect(freeLtNote(empty, catalog, false)).toBeNull();
    });
});
