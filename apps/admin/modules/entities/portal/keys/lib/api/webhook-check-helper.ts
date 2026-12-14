import { customAxios } from '@workspace/nest-admin-api';
import type { WebhookCheck } from '../../model/webhook-check';

/**
 * Проверка вебхука портала (бэк: @lib/cabinet
 * `admin/cabinet/portals/:portalId/webhook-check`) — путь руками поверх
 * общего `customAxios`, как в разделе «Кабинет».
 */
export class WebhookCheckHelper {
    check(portalId: number): Promise<WebhookCheck> {
        return customAxios<WebhookCheck>({
            url: `/api/admin/cabinet/portals/${portalId}/webhook-check`,
            method: 'POST',
        });
    }
}
