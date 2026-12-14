import { customAxios } from '@workspace/nest-admin-api';
import type {
    CabinetAuthCheck,
    CabinetAuthModeState,
    CabinetSwitchableAuthMode,
} from '../../model';

/**
 * Режим доступа бэкенда к порталу (бэк: @lib/cabinet
 * `admin/cabinet/portals/:portalId/auth-mode`) — пути руками поверх `customAxios`.
 */
export class CabinetAuthModeHelper {
    private base(portalId: number): string {
        return `/api/admin/cabinet/portals/${portalId}/auth-mode`;
    }

    get(portalId: number): Promise<CabinetAuthModeState> {
        return customAxios<CabinetAuthModeState>({ url: this.base(portalId), method: 'GET' });
    }

    /** Проверка готовности к OAuth; режим не меняет, может идти несколько секунд. */
    check(portalId: number): Promise<CabinetAuthCheck> {
        return customAxios<CabinetAuthCheck>({
            url: `${this.base(portalId)}/check`,
            method: 'POST',
        });
    }

    switchTo(portalId: number, mode: CabinetSwitchableAuthMode): Promise<CabinetAuthModeState> {
        return customAxios<CabinetAuthModeState>({
            url: this.base(portalId),
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            data: { mode },
        });
    }
}
