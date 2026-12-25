import { customAxios } from '@workspace/nest-admin-api';
import type { ConnectionFlow } from '../../model';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

const flowUrl = (portalId: number): string =>
    `/api/admin/cabinet/portals/${portalId}/connection-flow`;

/**
 * Шаги подключения портала (бэк: @lib/cabinet
 * `admin/cabinet/portals/:portalId/connection-flow`) — пути руками поверх
 * общего `customAxios`, как в разделе «Кабинет».
 */
export class ConnectionFlowHelper {
    get(portalId: number): Promise<ConnectionFlow> {
        return customAxios<ConnectionFlow>({
            url: flowUrl(portalId),
            method: 'GET',
        });
    }

    /** «Поля и сущности поставлены» — отметка руками; в ответе свежая сводка. */
    setEntitiesMark(portalId: number, done: boolean): Promise<ConnectionFlow> {
        return customAxios<ConnectionFlow>({
            url: `${flowUrl(portalId)}/entities-mark`,
            method: 'PUT',
            headers: JSON_HEADERS,
            data: { done },
        });
    }
}
