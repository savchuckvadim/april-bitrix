import { DELETE_CHECK_TEXT as TEXT } from './delete-check.const';
import type { DeleteTexts } from './delete-check.types';
import { isDeletionBlocked } from './delete-check.view';
import { DeleteCheckForm } from './DeleteCheckForm';
import { DeletionItemList } from './DeletionItemList';
import type { EntityDeletion } from './use-entity-deletion';

/** Содержимое окна: загрузка, «мешает удалить» или форма подтверждения. */
export const DeleteCheckBody = ({
    texts,
    deletion,
}: {
    texts: DeleteTexts;
    deletion: EntityDeletion;
}) => {
    const { check, isLoading, loadError, deleteError } = deletion;

    if (isLoading) return <p className="text-sm text-muted-foreground">{TEXT.loading}</p>;
    if (loadError || !check) {
        return (
            <p className="text-sm text-destructive">
                {TEXT.loadError}: {loadError}
            </p>
        );
    }

    return (
        <div className="space-y-3">
            {isDeletionBlocked(check) ? (
                <>
                    <p className="text-sm">{TEXT.blocked}</p>
                    {check.blockers.length > 0 && (
                        <DeletionItemList title={TEXT.blockers} items={check.blockers} />
                    )}
                </>
            ) : (
                <DeleteCheckForm check={check} texts={texts} deletion={deletion} />
            )}
            {deleteError && <p className="text-sm text-destructive">{deleteError}</p>}
        </div>
    );
};
