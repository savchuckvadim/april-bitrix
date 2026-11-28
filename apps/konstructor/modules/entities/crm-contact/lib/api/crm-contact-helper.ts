import { Bitrix, type IBXContact } from '@workspace/bitrix';
import {
    bindingContactIds,
    mergeContactSources,
    type ContactWriteFields,
    type MergedContactSources,
} from '@workspace/crm-contacts';
import type { CrmContactScope } from '../../model/types';

/**
 * Контакты Битрикса: привязки сделки и компании, выборка контактов по id,
 * создание, привязка к сделке и правка. Единственное место, где слайс
 * обращается к `@workspace/bitrix`.
 */
export class CrmContactHelper {
    /**
     * Контакты сделки и компании без дублей, у каждого пометка источника.
     * Ответ неполон, если упал один из двух запросов, поэтому ошибка
     * поднимается целиком: список «только из сделки» за полный выдавать нельзя.
     */
    async loadSources(scope: CrmContactScope): Promise<MergedContactSources> {
        const bitrix = Bitrix.getService();
        const [dealRows, companyRows] = await Promise.all([
            scope.dealId ? bitrix.deal.contactItemsGet(scope.dealId) : [],
            scope.companyId ? bitrix.company.contactItemsGet(scope.companyId) : [],
        ]);
        return mergeContactSources({
            dealIds: bindingContactIds(dealRows),
            companyIds: bindingContactIds(companyRows),
        });
    }

    /** Контакты по id: сколько бы их ни было (чанки по 50, батчем). */
    listByIds(ids: number[], select: string[]): Promise<IBXContact[]> {
        return Bitrix.getService().contact.listByIds(ids, select);
    }

    /** `crm.contact.add`: id созданного контакта. */
    async create(fields: ContactWriteFields): Promise<number> {
        const response = await Bitrix.getService().contact.set(fields);
        const id = Number(response?.result);
        if (!Number.isInteger(id) || id <= 0) {
            throw new Error('crm.contact.add не вернул id контакта');
        }
        return id;
    }

    /** `crm.deal.contact.add`: контакт дописывается к сделке, остальные остаются. */
    linkToDeal(dealId: number, contactId: number): Promise<boolean> {
        return Bitrix.getService().deal.contactAdd(dealId, contactId);
    }

    /** `crm.contact.update`: отказ портала поднимается ошибкой. */
    async update(contactId: number, fields: ContactWriteFields): Promise<void> {
        const response = await Bitrix.getService().contact.update(contactId, fields);
        if (!response?.result) throw new Error('crm.contact.update вернул отказ');
    }
}
