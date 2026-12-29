import { getFrontPortal } from '@workspace/nest-event-sales-api';
import type { Portal } from '@workspace/pbx';

/**
 * Слепок портала из бэка «Звонков» (POST /api/front/portal) — единственное
 * место импорта api-пакета для портала.
 *
 * Бэк отдаёт ту же форму, что раньше отдавал Laravel; приведение типа нужно,
 * потому что слепок описан дважды: спекой бэка и рукописным типом пакета pbx.
 */
export class PortalHelper {
    private api: ReturnType<typeof getFrontPortal>;

    constructor() {
        this.api = getFrontPortal();
    }

    async fetch(domain: string): Promise<Portal> {
        const { portal } = await this.api.frontPortalGetPortal({ domain });

        if (!portal) {
            throw new Error('Слепок портала: пустой ответ');
        }

        return portal as unknown as Portal;
    }
}
