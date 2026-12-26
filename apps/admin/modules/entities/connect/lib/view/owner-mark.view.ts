import type { ConnectionStepCode } from '@/modules/entities/portal/connection/model';
import { isWaitingStep } from '@/modules/entities/portal/connection/lib/view/connection-flow.view';
import { findStep } from '@/modules/entities/portal/connection/lib/view/connection-wizard.view';
import { OWNER_MARK as TEXT } from '../../consts/connect.const';
import type { ConnectionBoardPortal, ConnectionBoardStep } from '../../model';

const OWNER_STEP: ConnectionStepCode = 'owner';

/**
 * Чего не хватает владельцу портала — по шагу «Владелец»: не назначен или не
 * подтвердил почту. Организации ещё нет или всё в порядке — `null`.
 */
export const ownerMark = (
    steps: readonly ConnectionBoardStep[],
): string | null => {
    const owner = findStep(steps, OWNER_STEP);
    if (!owner) return null;
    if (isWaitingStep(owner)) return TEXT.emailNotVerified;
    return owner.status === 'todo' ? TEXT.missing : null;
};

/** Отметки о владельцах по порталам; доски нет — отметок нет. */
export const ownerMarks = (
    portals: readonly Pick<ConnectionBoardPortal, 'portalId' | 'steps'>[],
): ReadonlyMap<number, string> => {
    const marks = new Map<number, string>();
    portals.forEach(({ portalId, steps }) => {
        const mark = ownerMark(steps);
        if (mark !== null) marks.set(portalId, mark);
    });
    return marks;
};
