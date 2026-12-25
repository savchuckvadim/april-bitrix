import { describe, expect, it } from 'vitest';
import liveInit from '@/modules/entities/catalog/lib/__fixtures__/init-v2.live.json';
import { catalogFromInitV2, type InitV2Data } from '@/modules/entities/catalog';
import { defaultComposition, describeLtPackets } from '@/modules/entities/composition';
import { describeLtPacketLines, describeLtPacketsStrip, type LtPacketLine } from '../lt-packet-line.util';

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

describe('describeLtPacketsStrip — плашка в одну строку', () => {
    const line = (patch: Partial<LtPacketLine>): LtPacketLine => ({
        id: 'paid',
        label: 'Платный',
        title: 'Пакет LT не собран',
        note: 'сервисы не выбраны',
        isWarning: false,
        hint: null,
        ...patch,
    });

    it('пакетов нет — пустой текст: место держится, подсказки нет', () => {
        expect(describeLtPacketsStrip([])).toEqual({ text: '', items: [], hint: null, isWarning: false });
    });

    it('один пакет — фраза «метка. название — пояснение»', () => {
        const view = describeLtPacketsStrip([line({ isWarning: true })]);
        expect(view.text).toBe('Платный. Пакет LT не собран — сервисы не выбраны');
        expect(view.items).toEqual([{ id: 'paid', text: view.text }]);
        expect(view.isWarning).toBe(true);
    });

    it('несколько пакетов — весь список в одной строке и построчно в подсказке', () => {
        const view = describeLtPacketsStrip([
            line({ id: 'included', label: 'В комплекте', title: 'Офис', note: 'вес 6' }),
            line({ id: 'extra-1', label: 'Доп. пакет №1', title: 'Юрист 5', note: 'вес 5' }),
        ]);
        expect(view.text).toBe('В комплекте. Офис — вес 6 · Доп. пакет №1. Юрист 5 — вес 5');
        expect(view.items.map(item => item.id)).toEqual(['included', 'extra-1']);
        expect(view.isWarning).toBe(false);
    });

    it('подсказки пакетов целиком собираются в одну: она открывается сама', () => {
        const view = describeLtPacketsStrip([
            line({ id: 'included', hint: 'собран нестандартно: вес 6' }),
            line({ id: 'paid' }),
            line({ id: 'extra-1', hint: 'вторая причина' }),
        ]);
        expect(view.hint).toBe('собран нестандартно: вес 6\nвторая причина');
    });
});
