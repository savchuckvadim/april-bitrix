'use client';

import { useParams } from 'next/navigation';
import { DataImportPanel } from '@/modules/entities/portal/data-import';

/**
 * «Импорт данных» портала: колонки «Загрузки данных» kpi-sales — с каким
 * полем компании сопоставлены, наше поле, установка и лимиты загрузки.
 */
export default function PortalDataImportPage() {
    const params = useParams<{ portalId: string }>();
    const portalId = Number(params.portalId);

    if (!Number.isInteger(portalId) || portalId <= 0) {
        return (
            <p className="text-sm text-muted-foreground">
                Некорректный id портала в адресе страницы.
            </p>
        );
    }

    return <DataImportPanel portalId={portalId} />;
}
