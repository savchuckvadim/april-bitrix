'use client';

import Link from 'next/link';
import { ToneBadge } from '@workspace/april-ui/badges';
import { useConnectionFlow } from '@/modules/entities/portal/connection';
import { connectPortalHref } from '@/modules/entities/connect/consts/connect-routes.const';
import { stepStatusView } from '@/modules/entities/portal/connection/lib/view/connection-flow.view';
import { findStep } from '@/modules/entities/portal/connection/lib/view/connection-wizard.view';
import type { ConnectionStepCode } from '@/modules/entities/portal/connection/model';

const WEBHOOK_STEP: ConnectionStepCode = 'webhook';

/** Состояние вебхука портала — из шагов подключения; ведёт на этот шаг. */
export const WebhookStepBadge = ({ portalId }: { portalId: number }) => {
    const { state, steps } = useConnectionFlow(portalId);
    if (state === 'loading') return '…';

    const step = findStep(steps, WEBHOOK_STEP);
    const { label, tone } = stepStatusView(step?.status ?? null);

    return (
        <Link href={connectPortalHref(portalId, WEBHOOK_STEP)}>
            <ToneBadge tone={tone} size="sm" title={step?.summary || undefined}>
                {label}
            </ToneBadge>
        </Link>
    );
};
