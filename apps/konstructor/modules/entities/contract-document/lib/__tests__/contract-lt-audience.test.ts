import { describe, expect, it } from 'vitest';
import liveInit from '../../../catalog/lib/__fixtures__/init-v2.live.json';
import { catalogFromInitV2, type Catalog, type InitV2Data } from '../../../catalog';
import { defaultComposition } from '../../../composition';
import { buildContractLt } from '../contract-lt.util';

/**
 * Бесплатный LT без пакета своего веса («Офис» с ЧекДок Премиум на gsr, сделка
 * 219603: вес 6, пакеты 2/4/5/10). Клиентские документы получают его без
 * названия пакета, внутренние — с пометкой «собран нестандартно».
 */
const base = catalogFromInitV2(liveInit as unknown as InitV2Data);
const office = base.complects.byCode.office!;
const officeWithPremium = {
    ...office,
    defaults: {
        ...office.defaults,
        lt: office.defaults.lt.map(code => (code === 'ltcheckdoc' ? 'ltcheckdocprem' : code)),
    },
};
const catalog: Catalog = {
    ...base,
    complects: { ...base.complects, byCode: { ...base.complects.byCode, office: officeWithPremium } },
};
const composition = defaultComposition(officeWithPremium);

describe('buildContractLt: бесплатная часть без пакета своего веса', () => {
    it('договор и КП: состав есть, названия пакета нет', () => {
        const lt = buildContractLt(catalog, composition);
        expect(lt.freePacket).toBe('');
        expect(lt.freeServices.length).toBe(composition.lt.length);
    });

    it('отчёт о поставке и заявка: на месте названия пометка с весом', () => {
        const lt = buildContractLt(catalog, composition, false, 'internal');
        expect(lt.freePacket).toBe('собран нестандартно (вес 6, пакета такого веса нет)');
        expect(lt.freeServices.length).toBe(composition.lt.length);
    });

    it('стандартный «Офис»: название пакета одинаковое для всех документов', () => {
        const standard = defaultComposition(office);
        const client = buildContractLt(base, standard);
        expect(client.freePacket).not.toBe('');
        expect(buildContractLt(base, standard, false, 'internal').freePacket).toBe(client.freePacket);
    });
});
