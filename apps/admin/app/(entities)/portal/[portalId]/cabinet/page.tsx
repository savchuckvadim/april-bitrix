'use client';

import { useParams } from 'next/navigation';
import { CabinetPanel } from '@/modules/entities/portal/cabinet';
import { ConnectionFlowNotice } from '@/modules/entities/portal/connection';

/**
 * Кабинет клиента-портала: организация, участники и владелец, ссылки на
 * пароль, Telegram (бэк — @lib/cabinet, admin/cabinet/portals/:portalId).
 */
export default function PortalCabinetPage() {
    const params = useParams<{ portalId: string }>();
    const portalId = Number(params.portalId);

    if (!Number.isInteger(portalId) || portalId <= 0) {
        return (
            <p className="text-sm text-muted-foreground">
                Некорректный id портала в адресе страницы.
            </p>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <ConnectionFlowNotice portalId={portalId} />
            <CabinetPanel portalId={portalId} />
        </div>
    );
}
