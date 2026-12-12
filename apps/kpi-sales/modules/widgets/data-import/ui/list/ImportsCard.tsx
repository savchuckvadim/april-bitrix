'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { IconAction, SectionCard, Spinner } from '@workspace/april-ui';
import { DATA_IMPORT_TEXT, type DataImportListItem } from '@/modules/entities/data-import';
import type { DataImportContext, DataImportListResult } from '@/modules/feature/data-import';
import { NoteText } from '../common/NoteText';
import { RollbackDialog } from '../common/RollbackDialog';
import { ImportsTable } from './ImportsTable';

interface ImportsCardProps {
    context: DataImportContext;
    list: DataImportListResult;
    openId: string | null;
    onOpen: (importId: string) => void;
    /** Команда над строкой выполнена — открытая загрузка могла измениться. */
    onChanged: (importId: string) => void;
}

const T = DATA_IMPORT_TEXT.list;

/**
 * Загрузки портала: видят все сотрудники; останавливать, продолжать и
 * откатывать — автор и суперпользователь. Откат — с подтверждением.
 */
export const ImportsCard = ({ context, list, openId, onOpen, onChanged }: ImportsCardProps) => {
    const [rollbackItem, setRollbackItem] = useState<DataImportListItem | null>(null);
    const rollbackPending =
        rollbackItem !== null && list.pending?.importId === rollbackItem.importId;

    const confirmRollback = async () => {
        if (!rollbackItem) return;
        await list.run('rollback', rollbackItem.importId);
        onChanged(rollbackItem.importId);
        setRollbackItem(null);
    };

    return (
        <SectionCard
            title={T.title}
            description={T.description}
            actions={<IconAction icon={RefreshCw} label={DATA_IMPORT_TEXT.refresh} onClick={list.refresh} />}
        >
            {list.error && <NoteText kind="error">{list.error}</NoteText>}
            {list.items.length === 0 ? (
                list.loading ? (
                    <div className="flex justify-center py-4">
                        <Spinner />
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground">{T.empty}</p>
                )
            ) : (
                <ImportsTable
                    items={list.items}
                    names={context.employees.names}
                    viewer={context.viewer}
                    openId={openId}
                    pending={list.pending}
                    commandError={list.commandError}
                    onOpen={onOpen}
                    onCancel={importId => void list.run('cancel', importId).then(() => onChanged(importId))}
                    onRollback={setRollbackItem}
                />
            )}
            <RollbackDialog
                fileName={rollbackItem?.fileName ?? null}
                pending={rollbackPending}
                onConfirm={() => void confirmRollback()}
                onClose={() => setRollbackItem(null)}
            />
        </SectionCard>
    );
};
