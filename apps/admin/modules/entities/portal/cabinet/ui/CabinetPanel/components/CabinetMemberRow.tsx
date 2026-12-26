'use client';

import { ABadge, AButton } from '@workspace/april-ui';
import { TONE_TEXT } from '@workspace/april-ui/tones';
import { cn } from '@workspace/ui/lib/utils';
import { CABINET_TEXT as TEXT } from '../../../consts/cabinet.const';
import {
    useApproveCabinetMember,
    useCabinetPasswordLink,
    useMakeCabinetOwner,
    useRevokeCabinetMember,
} from '../../../lib/hooks/use-cabinet';
import { roleColor, roleTitle } from '../../../lib/view/cabinet-role';
import { emailMark } from '../../../lib/view/email-mark';
import type { CabinetMember, CabinetPasswordLink } from '../../../model';

interface CabinetMemberRowProps {
    portalId: number;
    member: CabinetMember;
    onLink: (link: CabinetPasswordLink) => void;
}

/** Участник: кто, роль, что с почтой и паролем, действия April. */
export const CabinetMemberRow = ({
    portalId,
    member,
    onLink,
}: CabinetMemberRowProps) => {
    const approve = useApproveCabinetMember(portalId);
    const makeOwner = useMakeCabinetOwner(portalId);
    const link = useCabinetPasswordLink(portalId, onLink);
    const revoke = useRevokeCabinetMember(portalId);
    const busy =
        approve.isPending ||
        makeOwner.isPending ||
        link.isPending ||
        revoke.isPending;
    const email = member.revoked ? null : emailMark(member);

    const confirmThen = (text: string, run: () => void) => () => {
        if (window.confirm(text)) run();
    };

    return (
        <tr className="border-b last:border-b-0 align-top">
            <td className="py-2 pr-4 text-sm">
                <div>
                    {member.lastName} {member.firstName}
                </div>
                <div className="text-xs text-muted-foreground">
                    {member.email ?? '—'}
                    {member.bitrixUserId ? ` · Б24 #${member.bitrixUserId}` : ''}
                </div>
            </td>
            <td className="py-2 pr-4">
                <ABadge
                    title={
                        member.revoked
                            ? TEXT.revoked
                            : roleTitle(member.role)
                    }
                    color={member.revoked ? 'grey' : roleColor(member.role)}
                    size="small"
                />
                {email && (
                    <div className={cn('mt-1 text-xs', TONE_TEXT[email.tone])}>
                        {email.label}
                    </div>
                )}
                {!member.hasPassword && !member.revoked && (
                    <div className="mt-1 text-xs text-muted-foreground">
                        {TEXT.noPassword}
                    </div>
                )}
            </td>
            <td className="py-2">
                {!member.revoked && (
                    <div className="flex flex-wrap justify-end gap-2">
                        {member.role === 'pending' && (
                            <AButton
                                title={TEXT.approve}
                                size="xsmall"
                                isActive={!busy}
                                clickHendler={() => approve.mutate(member.id)}
                            />
                        )}
                        {member.role !== 'owner' && (
                            <AButton
                                title={TEXT.makeOwnerAction}
                                size="xsmall"
                                color="grey"
                                isActive={!busy}
                                clickHendler={confirmThen(
                                    TEXT.makeOwnerConfirm,
                                    () => makeOwner.mutate(member.id),
                                )}
                            />
                        )}
                        <AButton
                            title={TEXT.passwordLink}
                            size="xsmall"
                            color="grey"
                            isActive={!busy}
                            clickHendler={() => link.mutate(member.id)}
                        />
                        <AButton
                            title={TEXT.revoke}
                            size="xsmall"
                            color="danger"
                            isActive={!busy}
                            clickHendler={confirmThen(TEXT.revokeConfirm, () =>
                                revoke.mutate(member.id),
                            )}
                        />
                    </div>
                )}
            </td>
        </tr>
    );
};
