'use client';

import { createPortal } from 'react-dom';
import { ConfirmDialog } from '@/modules/shared/ui/confirm-dialog';
import { confirmView } from '../../../../lib/view/person-actions.view';
import type { ConfirmAction, PeopleList, Person } from '../../../../model';

interface PersonConfirmProps {
    action: ConfirmAction;
    person: Person;
    lists: readonly PeopleList[];
    onConfirm: () => void;
    onClose: () => void;
}

/**
 * Подтверждение действия над человеком. Рисуется в конце страницы: внутри
 * карточки со стеклом окно растянулось бы на карточку, а не на экран.
 */
export const PersonConfirm = ({
    action,
    person,
    lists,
    onConfirm,
    onClose,
}: PersonConfirmProps) => {
    const view = confirmView(action, person, lists);

    return createPortal(
        <ConfirmDialog
            open
            onOpenChange={open => {
                if (!open) onClose();
            }}
            title={view.title}
            description={view.description}
            confirmLabel={view.confirmLabel}
            cancelLabel={view.cancelLabel}
            variant={view.isDanger ? 'destructive' : 'default'}
            onConfirm={onConfirm}
        />,
        document.body,
    );
};
