'use client';

import { ToneBadge } from '@workspace/april-ui';
import type { AprilConnectProbeView } from '../../../lib/view/april-connect-check.util';

interface AprilConnectProbeLineProps {
    probe: AprilConnectProbeView;
}

/** Строка опроса /api/health или /api/ready: итог, факты ответа и причина сбоя. */
export function AprilConnectProbeLine({ probe }: AprilConnectProbeLineProps) {
    return (
        <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{probe.title}</span>
                <span className="font-mono text-xs text-muted-foreground">{probe.path}</span>
                <ToneBadge tone={probe.tone} variant="soft" size="sm">
                    {probe.status}
                </ToneBadge>
            </div>
            {probe.facts && <p className="text-xs text-muted-foreground">{probe.facts}</p>}
            {probe.error && <p className="text-xs text-destructive">{probe.error}</p>}
        </div>
    );
}
