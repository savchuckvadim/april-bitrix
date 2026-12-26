'use client';

import { AButton } from '@workspace/april-ui';
import type { IssuedLinkView } from '@/modules/entities/portal/people/model';
import { IssuedLinkBox } from '@/modules/entities/portal/people/ui/PeoplePanel/components/dialogs/IssuedLinkBox';
import { OWNER_TEXT as TEXT } from '../../../consts/owner.const';
import { useOwnerLetter } from '../../../lib/hooks/use-owner-letter';
import type { OwnerLetterKind } from '../../../lib/view/owner.view';

interface OwnerLetterProps {
    portalId: number;
    membershipId: string;
    kind: OwnerLetterKind;
    /** Уже выпущенная ссылка: показана с «Скопировать», вторая не нужна. */
    issued: IssuedLinkView | null;
    onIssued: (link: IssuedLinkView) => void;
}

/** Владелец ещё не подтвердил почту: письмо ещё раз или ссылка в буфер. */
export const OwnerLetter = ({
    portalId,
    membershipId,
    kind,
    issued,
    onIssued,
}: OwnerLetterProps) => {
    const { issue, isPending } = useOwnerLetter(portalId, kind, onIssued);

    return (
        <div className="flex flex-col gap-2">
            {issued && <IssuedLinkBox link={issued} />}
            <div className="flex flex-wrap gap-2">
                <div>
                    <AButton
                        title={isPending ? TEXT.issuing : TEXT.sendLetter}
                        size="small"
                        color={issued ? 'grey' : 'april'}
                        isActive={!isPending}
                        clickHendler={() => issue(membershipId)}
                    />
                </div>
                {!issued && (
                    <div>
                        <AButton
                            title={TEXT.copyLink}
                            size="small"
                            color="grey"
                            isActive={!isPending}
                            clickHendler={() => issue(membershipId, true)}
                        />
                    </div>
                )}
            </div>
            <p className="text-xs text-muted-foreground">{TEXT.letterHint}</p>
        </div>
    );
};
