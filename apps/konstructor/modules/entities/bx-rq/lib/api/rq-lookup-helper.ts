import { getKonstructorRequisites } from '@workspace/nest-konstructor-api';
import type { RqLookupBank, RqLookupParty } from '../../model/dto';

/**
 * Поиск реквизитов в открытых реестрах через наш бэк (DaData за ним).
 * Единственное место импорта api-пакета для поиска. Запрос уходит только по
 * нажатию кнопки: на старте приложения его нет.
 */
export class RqLookupHelper {
    private api = getKonstructorRequisites();

    /** Организации и ИП по ИНН; у юрлица с филиалами записей несколько, `kpp` выбирает филиал. */
    async byInn(domain: string, inn: string, kpp?: string): Promise<RqLookupParty[]> {
        const response = await this.api.requisitesLookupLookup({ domain, inn, kpp: kpp ?? null });
        return response.items ?? [];
    }

    /** Банк по БИК; не найден: null. */
    async byBic(domain: string, bic: string): Promise<RqLookupBank | null> {
        const response = await this.api.requisitesLookupBank({ domain, bic });
        return response.bank ?? null;
    }
}
