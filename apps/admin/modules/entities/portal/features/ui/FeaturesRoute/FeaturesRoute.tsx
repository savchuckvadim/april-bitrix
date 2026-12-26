'use client';

import { useParams } from 'next/navigation';
import { parsePortalIdParam } from '@/modules/entities/hooks/lib/hooks-view';
import { FEATURES_TEXT as TEXT } from '../../consts/features.const';
import { FeaturesPanel } from '../FeaturesPanel/FeaturesPanel';

/**
 * Вкладка «Возможности» на странице с `[portalId]` в адресе; key — у другого
 * портала поиск и отбор начинаются заново.
 */
export const FeaturesRoute = () => {
    const params = useParams<{ portalId: string }>();
    const portalId = parsePortalIdParam(params.portalId);

    if (portalId === undefined) {
        return (
            <p className="text-sm text-muted-foreground">{TEXT.invalidId}</p>
        );
    }

    return (
        <div className="space-y-6">
            <header className="space-y-2">
                <h1 className="text-2xl font-bold">{TEXT.title}</h1>
                <p className="max-w-3xl text-sm text-muted-foreground">
                    {TEXT.description}
                </p>
                <p className="max-w-3xl text-sm text-muted-foreground">
                    {TEXT.manualNote}
                </p>
            </header>
            <FeaturesPanel key={portalId} portalId={portalId} />
        </div>
    );
};
