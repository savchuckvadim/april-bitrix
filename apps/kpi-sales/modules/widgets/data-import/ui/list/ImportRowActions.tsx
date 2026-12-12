'use client';

import {
    DATA_IMPORT_TEXT,
    dataImportActions,
    dataImportManageAccess,
    type DataImportListItem,
    type DataImportViewer,
} from '@/modules/entities/data-import';
import type { DataImportListPending } from '@/modules/feature/data-import';
import { ActionButton } from '../common/ActionButton';

interface ImportRowActionsProps {
    item: DataImportListItem;
    viewer: DataImportViewer;
    isOpen: boolean;
    pending: DataImportListPending | null;
    onOpen: (importId: string) => void;
    onCancel: (importId: string) => void;
    onRollback: (item: DataImportListItem) => void;
}

const T = DATA_IMPORT_TEXT.list;

/**
 * Действия строки: «Открыть» — всем; «Остановить», «Продолжить», «Откатить» —
 * автору и суперпользователю. «Продолжить» открывает загрузку: продолжению
 * нужны ответственные, их выбирают на открытой загрузке.
 */
export const ImportRowActions = ({
    item,
    viewer,
    isOpen,
    pending,
    onOpen,
    onCancel,
    onRollback,
}: ImportRowActionsProps) => {
    const actions = dataImportActions(item.status, dataImportManageAccess(item.createdByUserId, viewer));
    const busy = pending && pending.importId === item.importId ? pending.command : null;
    return (
        <div className="flex flex-wrap justify-end gap-1">
            {!isOpen && (
                <ActionButton variant="outline" onClick={() => onOpen(item.importId)}>
                    {T.open}
                </ActionButton>
            )}
            {actions.cancel && (
                <ActionButton variant="outline" pending={busy === 'cancel'} onClick={() => onCancel(item.importId)}>
                    {T.stop}
                </ActionButton>
            )}
            {actions.resumeWrite && (
                <ActionButton variant="outline" onClick={() => onOpen(item.importId)}>
                    {T.resume}
                </ActionButton>
            )}
            {actions.rollback && (
                <ActionButton variant="destructive" pending={busy === 'rollback'} onClick={() => onRollback(item)}>
                    {DATA_IMPORT_TEXT.rollback.button}
                </ActionButton>
            )}
        </div>
    );
};
