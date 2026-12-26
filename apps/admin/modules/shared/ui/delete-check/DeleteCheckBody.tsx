import { DELETE_CHECK_TEXT as TEXT } from './delete-check.const';
import type { DeleteTexts } from './delete-check.types';
import { isDeletionBlocked } from './delete-check.view';
import { DeleteCheckClose } from './DeleteCheckClose';
import { DeleteCheckForm } from './DeleteCheckForm';
import { DeletionItemList } from './DeletionItemList';
import type { EntityDeletion } from './use-entity-deletion';

interface DeleteCheckBodyProps {
    texts: DeleteTexts;
    deletion: EntityDeletion;
    onClose: () => void;
}

/** Содержимое окна: загрузка, «мешает удалить» или форма подтверждения. */
export const DeleteCheckBody = ({ texts, deletion, onClose }: DeleteCheckBodyProps) => {
    const { check, isLoading, loadError, deleteError } = deletion;
    const error = deleteError && <p className="text-sm text-destructive">{deleteError}</p>;

    if (check && !isLoading && !loadError && !isDeletionBlocked(check)) {
        return (
            <div className="space-y-3">
                <DeleteCheckForm
                    check={check}
                    texts={texts}
                    deletion={deletion}
                    onClose={onClose}
                />
                {error}
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {isLoading ? (
                <p className="text-sm text-muted-foreground">{TEXT.loading}</p>
            ) : loadError || !check ? (
                <p className="text-sm text-destructive">
                    {TEXT.loadError}: {loadError}
                </p>
            ) : (
                <>
                    <p className="text-sm">{TEXT.blocked}</p>
                    {check.blockers.length > 0 && (
                        <DeletionItemList title={TEXT.blockers} items={check.blockers} />
                    )}
                </>
            )}
            {error}
            <div className="flex justify-end">
                <DeleteCheckClose onClose={onClose} />
            </div>
        </div>
    );
};
