'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { IconAction, SectionCard, Spinner } from '@workspace/april-ui';
import { DATA_IMPORT_TEXT, type DataImportListItem } from '@/modules/entities/data-import';
import type { DataImportContext, DataImportListResult } from '@/modules/feature/data-import';
import { NoteText } from '../common/NoteText';
import { RollbackDialog } from '../common/RollbackDialog';
import { ImportsTable } from './ImportsTable';
import { NewImportButton } from './NewImportButton';

interface ImportsCardProps {
    context: DataImportContext;
    list: DataImportListResult;
    onOpen: (importId: string) => void;
    onNew: () => void;
}

const T = DATA_IMPORT_TEXT.list;

/**
 * Загрузки портала: видят все сотрудники; останавливать, продолжать и
 * откатывать — автор и суперпользователь. Откат — с подтверждением.
 */
export const ImportsCard = ({ context, list, onOpen, onNew }: ImportsCardProps) => {
    const [rollbackItem, setRollbackItem] = useState<DataImportListItem | null>(null);
    const rollbackPending =
        rollbackItem !== null && list.pending?.importId === rollbackItem.importId;
    const empty = list.items.length === 0 && !list.loading;
    const newButton = <NewImportButton viewer={context.viewer} onClick={onNew} />;

    const confirmRollback = async () => {
        if (!rollbackItem) return;
        await list.run('rollback', rollbackItem.importId);
        setRollbackItem(null);
    };

    return (
        <SectionCard
            title={T.title}
            description={T.description}
            actions={
                <div className="flex items-center gap-2">
                    <IconAction icon={RefreshCw} label={DATA_IMPORT_TEXT.refresh} onClick={list.refresh} />
                    {/* У пустого списка кнопка стоит под подсказкой. */}
                    {!empty && newButton}
                </div>
            }
        >
            {list.error && <NoteText kind="error">{list.error}</NoteText>}
            {list.items.length === 0 ? (
                list.loading ? (
                    <div className="flex justify-center py-4">
                        <Spinner />
                    </div>
                ) : (
                    <div className="flex flex-col items-start gap-2">
                        <p className="text-sm text-muted-foreground">
                            {T.empty}. {T.emptyHint}
                        </p>
                        {newButton}
                    </div>
                )
            ) : (
                <ImportsTable
                    items={list.items}
                    names={context.employees.names}
                    viewer={context.viewer}
                    pending={list.pending}
                    commandError={list.commandError}
                    onOpen={onOpen}
                    onCancel={importId => void list.run('cancel', importId)}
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
