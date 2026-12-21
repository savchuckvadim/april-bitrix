import type { Catalog } from '@/modules/entities/catalog';
import { describeLtPackets, ltPackageName, type Composition } from '@/modules/entities/composition';

/**
 * Строка под основным набором быстрого счёта: что входит в комплект бесплатно
 * из Legal Tech. Бесплатной части нет или сервисы не выбраны — null.
 */
export const freeLtNote = (
    composition: Composition | undefined,
    catalog: Catalog,
    serviceDepartment: boolean,
): string | null => {
    if (!composition) return null;
    const packets = describeLtPackets(composition, {
        catalog,
        complect: catalog.complects.byCode[composition.complectCode] ?? null,
        serviceDepartment,
    });
    const included = packets.find(packet => packet.kind === 'included' && packet.services.length > 0);
    if (!included) return null;
    const title = included.package ? ltPackageName(included.package) : included.title;
    const services = included.services.map(service => service.name).join(', ');
    return `Входит бесплатно: ${title} (${services})`;
};
