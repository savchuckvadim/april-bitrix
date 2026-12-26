'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AButton } from '@workspace/april-ui';
import { FieldCombobox } from '@workspace/april-ui/fields';
import { PERSON_CONFIRM_TEXT } from '@/modules/entities/portal/people/consts/person-actions.const';
import { useUpdatePerson } from '@/modules/entities/portal/people/lib/hooks/use-person-actions';
import { ConfirmDialog } from '@/modules/shared/ui/confirm-dialog';
import { OWNER_TEXT as TEXT } from '../../../consts/owner.const';
import { transferOptions } from '../../../lib/view/owner.view';
import type { CabinetMember } from '../../../model';

const CONFIRM = PERSON_CONFIRM_TEXT.makeOwner;

interface OwnerTransferProps {
    portalId: number;
    members: readonly CabinetMember[];
}

/**
 * Передать права другому человеку портала — с вопросом: прежний владелец
 * станет сотрудником. Окно рисуется в конце страницы: внутри карточки со
 * стеклом оно растянулось бы на карточку, а не на экран.
 */
export const OwnerTransfer = ({ portalId, members }: OwnerTransferProps) => {
    const [pickedId, setPickedId] = useState<string | undefined>(undefined);
    const [isAsking, setIsAsking] = useState(false);
    const update = useUpdatePerson(portalId);
    const options = transferOptions(members);
    const picked = options.find(option => option.value === pickedId);

    if (options.length === 0) {
        return (
            <p className="text-xs text-muted-foreground">
                {TEXT.transferNobody}
            </p>
        );
    }

    return (
        <div className="flex max-w-md flex-col gap-2">
            <FieldCombobox
                id="cabinet-owner-transfer"
                label={TEXT.transferTo}
                options={options}
                value={pickedId}
                onChange={setPickedId}
                placeholder={TEXT.transferPlaceholder}
                searchPlaceholder={TEXT.transferSearch}
                emptyText={TEXT.transferEmpty}
                disabled={update.isPending}
            />
            <div className="w-48">
                <AButton
                    title={TEXT.transfer}
                    size="small"
                    color="grey"
                    isActive={picked !== undefined && !update.isPending}
                    clickHendler={() => setIsAsking(true)}
                />
            </div>
            {isAsking &&
                picked &&
                createPortal(
                    <ConfirmDialog
                        open
                        onOpenChange={setIsAsking}
                        title={CONFIRM.title}
                        description={CONFIRM.description(picked.label, '')}
                        confirmLabel={CONFIRM.confirm}
                        cancelLabel={CONFIRM.cancel}
                        onConfirm={() =>
                            update.mutate({
                                membershipId: picked.value,
                                payload: { role: 'owner' },
                            })
                        }
                    />,
                    document.body,
                )}
        </div>
    );
};
