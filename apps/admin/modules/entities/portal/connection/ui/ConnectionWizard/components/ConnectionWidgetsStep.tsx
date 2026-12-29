'use client';

import { PortalWidgetsBlock } from '@/modules/entities/portal/cabinet';
import { CabinetCardGate } from './CabinetCardGate';

/** Шаг «Виджеты»: отметить нужные и сразу поставить на портал. */
export const ConnectionWidgetsStep = ({ portalId }: { portalId: number }) => (
    <CabinetCardGate portalId={portalId}>
        {card => <PortalWidgetsBlock portalId={portalId} app={card.app} />}
    </CabinetCardGate>
);
