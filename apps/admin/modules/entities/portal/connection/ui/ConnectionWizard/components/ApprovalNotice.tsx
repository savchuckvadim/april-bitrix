'use client';

import type { ConnectionFlow } from '../../../model';
import { BlockedNotice } from './BlockedNotice';
import { PendingNotice } from './PendingNotice';

/** Плашка над шагами: портал ждёт одобрения или отключён; иначе — ничего. */
export const ApprovalNotice = ({ flow }: { flow: ConnectionFlow }) => {
    if (flow.approval === 'pending') return <PendingNotice flow={flow} />;
    if (flow.approval === 'blocked') {
        return <BlockedNotice portalId={flow.portalId} />;
    }
    return null;
};
