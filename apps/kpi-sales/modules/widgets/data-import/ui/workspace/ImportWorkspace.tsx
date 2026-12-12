'use client';

import { useState } from 'react';
import { Spinner } from '@workspace/april-ui';
import {
    dataImportActions,
    dataImportManageAccess,
    type DataImportListItem,
    type DataImportUpload,
} from '@/modules/entities/data-import';
import {
    useDataImportColumns,
    useDataImportPreflight,
    useDataImportPreview,
    useWriteForm,
    type DataImportContext,
    type DataImportSessionResult,
} from '@/modules/feature/data-import';
import { NoteText } from '../common/NoteText';
import { RollbackDialog } from '../common/RollbackDialog';
import { DuplicatesCard } from '../duplicates/DuplicatesCard';
import { PreviewSlot } from '../preview/PreviewSlot';
import { WriteCard } from '../write/WriteCard';
import { ImportHeader } from './ImportHeader';

interface ImportWorkspaceProps {
    importId: string;
    context: DataImportContext;
    session: DataImportSessionResult;
    /** Разбор файла, если его загрузили в этом окне. */
    upload: DataImportUpload | null;
    imports: readonly DataImportListItem[];
    onOpen: (importId: string | null) => void;
}

/**
 * Открытая загрузка: заголовок, предпросмотр (только что загруженный или
 * сохранённый), проверка дублей и запись (с проверкой полей портала до запуска). Кнопки — по состоянию и правам: автор и
 * суперпользователь; чужим и в «Смотреть как…» — подсказка вместо кнопок.
 */
export const ImportWorkspace = ({ importId, context, session, upload, imports, onOpen }: ImportWorkspaceProps) => {
    const writeForm = useWriteForm(importId);
    const [rollbackOpen, setRollbackOpen] = useState(false);
    const { state } = session;
    const preview = useDataImportPreview(importId, context.domain, upload);
    const columns = useDataImportColumns(importId, context.domain);
    const check = useDataImportPreflight(importId, context.domain, state?.session.status ?? null);

    if (!state) {
        return session.loadError ? (
            <NoteText kind="error">{session.loadError}</NoteText>
        ) : (
            <div className="flex justify-center py-6">
                <Spinner />
            </div>
        );
    }

    const access = dataImportManageAccess(state.session.createdByUserId, context.viewer);
    const actions = dataImportActions(state.session.status, access);
    const domain = context.domain ?? state.session.domain;

    const confirmRollback = async () => {
        await session.run('rollback');
        setRollbackOpen(false);
    };

    return (
        <div className="space-y-3">
            <ImportHeader
                session={state.session}
                names={context.employees.names}
                onRefresh={session.refresh}
                onClose={() => onOpen(null)}
            />
            {access.reason && <NoteText kind="warning">{access.reason}</NoteText>}
            {session.actionError && <NoteText kind="error">{session.actionError}</NoteText>}
            {session.loadError && <NoteText kind="error">{session.loadError}</NoteText>}
            <PreviewSlot
                preview={preview}
                columns={columns}
                domain={domain}
                atStart={state.session.status === 'uploaded'}
                names={context.employees.names}
                onOpenImport={onOpen}
            />
            <DuplicatesCard
                session={session}
                actions={actions}
                access={access}
                domain={domain}
                names={context.employees.names}
                imports={imports}
                writeForm={writeForm}
            />
            <WriteCard
                session={session}
                actions={actions}
                employees={context.employees}
                selfId={context.viewer.userId}
                writeForm={writeForm}
                check={check}
                onRollback={() => setRollbackOpen(true)}
            />
            <RollbackDialog
                fileName={rollbackOpen ? state.session.fileName : null}
                pending={session.pending === 'rollback'}
                onConfirm={() => void confirmRollback()}
                onClose={() => setRollbackOpen(false)}
            />
        </div>
    );
};
