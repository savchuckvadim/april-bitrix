import { describe, expect, it } from 'vitest';
import liveInit from '@/modules/entities/catalog/lib/__fixtures__/init-v2.live.json';
import { catalogFromInitV2, type InitV2Data } from '@/modules/entities/catalog';
import { defaultComposition, describeLtPackets } from '@/modules/entities/composition';
import { describeLtPacketLines } from '../lt-packet-line.util';

const catalog = catalogFromInitV2(liveInit as unknown as InitV2Data);
const office = catalog.complects.byCode.office!;

describe('describeLtPacketLines', () => {
    it('бесплатная часть без пакета своего веса: предупреждение и подсказка с полным текстом', () => {
        const complect = {
            ...office,
            defaults: {
                ...office.defaults,
                lt: office.defaults.lt.map(code => (code === 'ltcheckdoc' ? 'ltcheckdocprem' : code)),
            },
        };
        const packets = describeLtPackets(defaultComposition(complect), { catalog, complect });
        const [included] = describeLtPacketLines(packets, { catalog, complect });
        expect(included).toMatchObject({ label: 'В комплекте', note: 'нет пакета веса 6', isWarning: true });
        expect(included?.hint).toContain('собран нестандартно: вес 6');
    });

    it('стандартный «Офис»: без подсказки', () => {
        const packets = describeLtPackets(defaultComposition(office), { catalog, complect: office });
        const [included] = describeLtPacketLines(packets, { catalog, complect: office });
        expect(included?.hint).toBeNull();
        expect(included?.isWarning).toBe(false);
    });
});
