import { BxContactRepository } from '../repository/bx-contact.repository';
import {
    BitrixBaseApi,
    batchRows,
    flattenBatchResults,
    runExclusiveBatch,
} from '../../../../core';
import {
    IBXContact,
    IBXContactFilter,
} from '../interface/bx-contact.interface';
import {
    CONTACT_BATCH_CMD_LIMIT,
    CONTACT_LIST_CMD,
    CONTACT_LIST_PAGE_SIZE,
    chunkList,
    normalizeContactIds,
    orderRowsByIds,
} from '../lib/contact-ids.util';

export class BxContactService {
    private repo!: BxContactRepository;
    private api!: BitrixBaseApi;

    clone(api: BitrixBaseApi): BxContactService {
        const instance = new BxContactService();
        instance.init(api);
        return instance;
    }

    init(api: BitrixBaseApi) {
        this.api = api;
        this.repo = new BxContactRepository(api);
    }

    get(contactId: number) {
        return this.repo.get(contactId);
    }

    getList(filter: IBXContactFilter, select?: string[]) {
        return this.repo.getList(filter, select);
    }

    /**
     * Контакты по списку id, сколько бы их ни было.
     *
     * Один `crm.contact.list` отдаёт страницу в 50 строк, поэтому id режутся
     * на чанки по 50 (фильтр `ID` с массивом — IN), и каждый чанк целиком
     * помещается в страницу. Один чанк — обычный вызов; больше — чанки уходят
     * одним батчем (до 50 команд, дальше следующий батч). Строки приходят в
     * порядке запрошенных id; контакт без прав или удалённый выпадает.
     *
     * Без `select` Битрикс не отдаёт мультиполя и пользовательские поля:
     * телефоны, почту и `UF_CRM_*` нужно перечислить.
     *
     * Нет ответа на часть чанков: поднимается ошибка. Неполный список
     * нельзя выдавать за полный.
     */
    async listByIds(
        ids: ReadonlyArray<number | string | null | undefined>,
        select?: string[],
    ): Promise<IBXContact[]> {
        const unique = normalizeContactIds(ids);
        if (!unique.length) return [];

        const pages = chunkList(unique, CONTACT_LIST_PAGE_SIZE);
        const rows: IBXContact[] = [];

        if (pages.length === 1) {
            const response = await this.repo.getList({ ID: pages[0] }, select);
            rows.push(...(response?.result ?? []));
            return orderRowsByIds(rows, unique);
        }

        for (const group of chunkList(pages, CONTACT_BATCH_CMD_LIMIT)) {
            const raw = await runExclusiveBatch(this.api, () => {
                group.forEach((page, index) => {
                    void this.repo.getListBtch(
                        `${CONTACT_LIST_CMD}${index}`,
                        { ID: page },
                        select,
                    );
                });
                return group.length;
            });
            const flat = flattenBatchResults(raw);
            group.forEach((_page, index) => {
                const value = flat[`${CONTACT_LIST_CMD}${index}`];
                if (value === undefined) {
                    throw new Error(
                        'crm.contact.list: нет ответа на часть выборки контактов',
                    );
                }
                rows.push(...(batchRows(value) as IBXContact[]));
            });
        }
        return orderRowsByIds(rows, unique);
    }

    set(data: Partial<IBXContact>) {
        return this.repo.set(data);
    }

    update(contactId: number | string, data: Partial<IBXContact>) {
        return this.repo.update(contactId, data);
    }

    getFieldsList(filter: { [key: string]: any }, select?: string[]) {
        return this.repo.getFieldList(filter, select);
    }

    getField(id: number | string) {
        return this.repo.getField(id);
    }
}
