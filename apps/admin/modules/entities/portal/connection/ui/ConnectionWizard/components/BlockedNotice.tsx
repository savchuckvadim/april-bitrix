'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import { GuideLink } from '@/modules/shared/ui/guide';
import {
    APPROVAL_TEXT as TEXT,
    connectionLinks,
} from '../../../consts/connection.const';

/** Портал отключён: где вернуть доступ. */
export const BlockedNotice = ({ portalId }: { portalId: number }) => (
    <SectionCard title={TEXT.blockedTitle} tone="destructive" accent>
        <p className="text-sm">{TEXT.blockedText}</p>
        <GuideLink
            link={{
                title: TEXT.openApplication,
                href: connectionLinks.application(portalId),
            }}
        />
    </SectionCard>
);
