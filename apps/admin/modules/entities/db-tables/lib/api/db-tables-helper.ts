import { getAdminMaintenance } from '@workspace/nest-admin-api';
import type { DbCleanupRequestDto } from '@workspace/nest-admin-api';

/** Единственное место с импортом клиента раздела «База данных». */
export class DbTablesHelper {
    private api: ReturnType<typeof getAdminMaintenance>;

    constructor() {
        this.api = getAdminMaintenance();
    }

    /** Таблицы базы с размерами и наборы, которые можно очистить. */
    async overview() {
        return this.api.dbTablesOverview();
    }

    /** Очистить набор таблиц (подтверждение — ключ набора). */
    async cleanup(request: DbCleanupRequestDto) {
        return this.api.dbTablesCleanup(request);
    }
}
