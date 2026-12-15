'use client';

import { useState } from 'react';
import { CABINET_TEXT as TEXT } from '../../../consts/cabinet.const';
import type { CabinetPasswordLink, CabinetPortalCard } from '../../../model';
import { CabinetAddMemberForm } from './CabinetAddMemberForm';
import { CabinetMemberRow } from './CabinetMemberRow';
import { PasswordLinkNotice } from './PasswordLinkNotice';

interface CabinetMembersBlockProps {
    card: CabinetPortalCard;
}

/**
 * Участники кабинета и владелец: список, «Дать доступ» (только когда портал
 * привязан к организации) и выпущенная ссылка на пароль.
 */
export const CabinetMembersBlock = ({ card }: CabinetMembersBlockProps) => {
    const [link, setLink] = useState<CabinetPasswordLink | null>(null);

    return (
        <div className="flex flex-col gap-6">
            {link && <PasswordLinkNotice link={link} onClose={() => setLink(null)} />}

            <div className="flex flex-col gap-2">
                <h4 className="text-sm font-medium">{TEXT.membersTitle}</h4>
                {card.members.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{TEXT.membersEmpty}</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[40rem] text-left">
                            <tbody>
                                {card.members.map(member => (
                                    <CabinetMemberRow
                                        key={member.id}
                                        portalId={card.portalId}
                                        member={member}
                                        onLink={setLink}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {card.clientId !== null && (
                <div className="border-t pt-4">
                    <CabinetAddMemberForm portalId={card.portalId} onLink={setLink} />
                </div>
            )}
        </div>
    );
};
