import { customAxios } from '@workspace/nest-admin-api';
import type { ConnectionFlow } from '../../model';

/**
 * Шаги подключения портала (бэк: @lib/cabinet
 * `admin/cabinet/portals/:portalId/connection-flow`) — путь руками поверх
 * общего `customAxios`, как в разделе «Кабинет».
 */
export class ConnectionFlowHelper {
    get(portalId: number): Promise<ConnectionFlow> {
        return customAxios<ConnectionFlow>({
            url: `/api/admin/cabinet/portals/${portalId}/connection-flow`,
            method: 'GET',
        });
    }
}
