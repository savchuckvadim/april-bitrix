'use client';

import { useParams } from 'next/navigation';
import { ConnectionFlowPanel } from '@/modules/entities/portal/connection';

/**
 * Подключение портала к April: шаги по порядку со статусами и рабочими
 * блоками (бэк — @lib/cabinet, admin/cabinet/portals/:portalId/connection-flow).
 */
export default function PortalConnectionPage() {
    const params = useParams<{ portalId: string }>();
    const portalId = Number(params.portalId);

    if (!Number.isInteger(portalId) || portalId <= 0) {
        return (
            <p className="text-sm text-muted-foreground">
                Некорректный id портала в адресе страницы.
            </p>
        );
    }

    return <ConnectionFlowPanel portalId={portalId} />;
}
