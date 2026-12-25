'use client';

import { useState } from 'react';
import { ApprovalActionDtoAction } from '@workspace/nest-admin-api';
import { AButton } from '@workspace/april-ui';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { useDecideApplication } from '@/modules/entities/marketplace/applications';
import { ConfirmDialog } from '@/modules/shared/ui/confirm-dialog';
import { GuideLink } from '@/modules/shared/ui/guide';
import {
    APPROVAL_TEXT as TEXT,
    connectionLinks,
} from '../../../consts/connection.const';
import type { ConnectionFlow } from '../../../model';

/**
 * Клиент установил приложение сам: принять портал в работу прямо отсюда —
 * то же одобрение, что в «Заявках».
 */
export const PendingNotice = ({ flow }: { flow: ConnectionFlow }) => {
    const decide = useDecideApplication();
    const [confirming, setConfirming] = useState(false);

    const accept = () =>
        decide.mutate({
            portalId: String(flow.portalId),
            dto: { action: ApprovalActionDtoAction.approve },
        });

    return (
        <SectionCard title={TEXT.pendingTitle} tone="warning" accent>
            <p className="text-sm">{TEXT.pendingText}</p>
            {flow.client === null && (
                <p className="text-sm text-muted-foreground">
                    {TEXT.pendingNoClient}
                </p>
            )}
            <div className="flex flex-wrap items-center gap-4">
                <div className="w-48">
                    <AButton
                        title={decide.isPending ? TEXT.accepting : TEXT.accept}
                        size="small"
                        isActive={!decide.isPending}
                        clickHendler={() => setConfirming(true)}
                    />
                </div>
                <GuideLink
                    link={{
                        title: TEXT.openApplication,
                        href: connectionLinks.application(flow.portalId),
                    }}
                />
            </div>
            <ConfirmDialog
                open={confirming}
                onOpenChange={setConfirming}
                title={TEXT.accept}
                description={TEXT.confirm(flow.domain ?? TEXT.thisPortal)}
                confirmLabel={TEXT.accept}
                onConfirm={accept}
            />
        </SectionCard>
    );
};
