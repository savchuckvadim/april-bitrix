import { customAxios } from '@workspace/nest-admin-api';
import type { PortalFeatures } from '../../model';

/**
 * Возможности портала (бэк: `admin/cabinet/portals/:portalId/features`) —
 * путь руками поверх общего `customAxios`, как у «Сотрудников». Сервер
 * отвечает по своей базе, в Битрикс24 не ходит.
 */
export class FeaturesHelper {
    get(portalId: number): Promise<PortalFeatures> {
        return customAxios<PortalFeatures>({
            url: `/api/admin/cabinet/portals/${portalId}/features`,
            method: 'GET',
        });
    }
}
