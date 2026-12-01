import type { Catalog } from '../../catalog';
import {
    describeLtPackets,
    isLtFreeNonstandard,
    ltNonstandardFreeTitle,
    ltPackageName,
    type Composition,
    type LtPacketView,
} from '../../composition';
import type { ContractLt } from '../model/dto';

const namesOf = (packet: LtPacketView): string[] => packet.services.map(service => service.name);

const titleOf = (packet: LtPacketView): string => (packet.package ? ltPackageName(packet.package) : packet.title);

/**
 * Для кого документ: client — договор, КП (бесплатная часть без пакета своего
 * веса идёт без названия); internal — отчёт о поставке и заявка поставки (на
 * месте названия пометка «собран нестандартно», ltNonstandardFreeTitle).
 */
export type LtAudience = 'client' | 'internal';

const freePacketName = (included: LtPacketView | undefined, audience: LtAudience): string => {
    if (!included) return '';
    if (included.package) return ltPackageName(included.package);
    return audience === 'internal' && isLtFreeNonstandard(included) ? ltNonstandardFreeTitle(included) : '';
};

/**
 * Legal Tech договора и отчёта о поставке (легаси getPaymentPacketsString):
 * бесплатная часть комплекта и все собранные платные пакеты. Названия пакетов
 * каталожные: своё имя менеджера — для строк цен, в договор идёт имя товара.
 * `paidPackets` — каждый платный пакет со своим составом: из них бэк строит по
 * паре строк спецификации на пакет. `paidPacket`/`paidServices` — прежняя
 * склейка в одну строку для бэка, который списка ещё не знает.
 */
export const buildContractLt = (
    catalog: Catalog,
    composition: Composition,
    serviceDepartment = false,
    audience: LtAudience = 'client',
): ContractLt => {
    const packets = describeLtPackets(composition, {
        catalog,
        complect: catalog.complects.byCode[composition.complectCode] ?? null,
        serviceDepartment,
    });
    const included = packets.find(packet => packet.kind === 'included' && packet.services.length);
    const paid = packets.filter(packet => packet.isProduct);

    return {
        freePacket: freePacketName(included, audience),
        freeServices: included ? namesOf(included) : [],
        paidPacket: paid.map(titleOf).join(', '),
        paidServices:
            paid.length > 1
                ? paid.map(packet => `${titleOf(packet)}: ${namesOf(packet).join(', ')}`)
                : paid.flatMap(namesOf),
        paidPackets: paid.map(packet => ({ name: titleOf(packet), services: namesOf(packet) })),
    };
};
