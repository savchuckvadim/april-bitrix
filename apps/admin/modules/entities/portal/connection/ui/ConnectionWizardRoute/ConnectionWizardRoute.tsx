'use client';

import { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { parsePortalIdParam } from '@/modules/entities/hooks/lib/hooks-view';
import { CONNECTION_TEXT as TEXT } from '../../consts/connection.const';
import { ConnectionWizard } from '../ConnectionWizard/ConnectionWizard';

/**
 * Мастер на странице с `[portalId]` в адресе — раздел «Подключение» и
 * вкладка портала. Suspense — граница для `useSearchParams` мастера (шаг
 * в `?step=`); key — у другого портала всё начинается заново.
 */
export const ConnectionWizardRoute = () => {
    const params = useParams<{ portalId: string }>();
    const portalId = parsePortalIdParam(params.portalId);

    if (portalId === undefined) {
        return (
            <p className="text-sm text-muted-foreground">{TEXT.invalidId}</p>
        );
    }

    return (
        <Suspense fallback={null}>
            <ConnectionWizard key={portalId} portalId={portalId} />
        </Suspense>
    );
};
