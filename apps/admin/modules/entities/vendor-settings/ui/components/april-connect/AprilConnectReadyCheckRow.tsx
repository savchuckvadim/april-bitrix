'use client';

import { ToneBadge } from '@workspace/april-ui';
import type { AprilConnectReadyCheckView } from '../../../lib/view/april-connect-check.util';

interface AprilConnectReadyCheckRowProps {
    check: AprilConnectReadyCheckView;
}

/** Одна проверка /api/ready: отметка, название и пояснение сервера. */
export function AprilConnectReadyCheckRow({ check }: AprilConnectReadyCheckRowProps) {
    return (
        <li className="flex flex-wrap items-center gap-2">
            <ToneBadge tone={check.tone} variant="soft" size="sm">
                {check.status}
            </ToneBadge>
            <span>{check.title}</span>
            {check.detail && (
                <span className="text-xs text-muted-foreground">{check.detail}</span>
            )}
        </li>
    );
}
