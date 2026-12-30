import { getFrontPortal } from '@workspace/nest-event-sales-api';
import type { Portal } from '@workspace/pbx';
import { EVENT_SALES_PORTAL_PARTS } from './portal-parts';

/**
 * Слепок портала из бэка «Звонков» (POST /api/front/portal/parts): только
 * нужные приложению части.
 *
 * Форма каждой части та же, что раньше отдавал Laravel; приведение типа нужно,
 * потому что слепок описан дважды: спекой бэка и рукописным типом пакета pbx.
 */
export class PortalHelper {
    private api: ReturnType<typeof getFrontPortal>;

    constructor() {
        this.api = getFrontPortal();
    }

    async fetch(domain: string): Promise<Portal> {
        const parts = await this.api.frontPortalGetPortalParts({
            domain,
            parts: EVENT_SALES_PORTAL_PARTS,
        });

        if (!parts) {
            throw new Error('Слепок портала: пустой ответ');
        }

        return parts as unknown as Portal;
    }
}
