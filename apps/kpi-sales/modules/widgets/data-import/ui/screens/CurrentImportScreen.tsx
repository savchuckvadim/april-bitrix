'use client';

import { useEffect, useRef, useState } from 'react';
import { Spinner } from '@workspace/april-ui';
import {
    dataImportActions,
    dataImportManageAccess,
    defaultImportStep,
    type DataImportListItem,
    type DataImportStep,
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
import { ImportHeader } from '../workspace/ImportHeader';
import { ImportStepFooter } from '../workspace/ImportStepFooter';
import { ImportSteps } from '../workspace/ImportSteps';
import { WriteCard } from '../write/WriteCard';

interface CurrentImportScreenProps {
    importId: string;
    /** Шаг из адреса; null — выбрать по состоянию загрузки. */
    step: DataImportStep | null;
    context: DataImportContext;
    session: DataImportSessionResult;
    /** Разбор файла, если его загрузили в этом окне. */
    upload: DataImportUpload | null;
    imports: readonly DataImportListItem[];
    onStep: (step: DataImportStep) => void;
    onOpen: (importId: string) => void;
    onList: () => void;
}

/**
 * Открытая загрузка: заголовок, вкладки-шаги и один шаг под ними. Выбор
 * перед записью и решения по дублям живут здесь, выше вкладок, — при смене
 * шага не теряются. Кнопки — по состоянию и правам: автор и суперпользователь;
 * чужим и в «Смотреть как…» — подсказка вместо кнопок.
 */
export const CurrentImportScreen = ({
    importId,
    step,
    context,
    session,
    upload,
    imports,
    onStep,
    onOpen,
    onList,
}: CurrentImportScreenProps) => {
    const writeForm = useWriteForm(importId);
    const [rollbackOpen, setRollbackOpen] = useState(false);
    const topRef = useRef<HTMLDivElement>(null);
    // Сразу после перехода в session ещё может лежать прошлая загрузка.
    const state = session.state?.session.importId === importId ? session.state : null;
    const status = state?.session.status ?? null;
    const preview = useDataImportPreview(importId, context.domain, upload);
    const columns = useDataImportColumns(importId, context.domain);
    const check = useDataImportPreflight(importId, context.domain, status);

    // Шага в адресе нет — выбираем один раз и закрепляем в адресе: дальше
    // смена состояния страницу не переключает.
    useEffect(() => {
        if (!step && status) onStep(defaultImportStep(status));
    }, [step, status, onStep]);

    if (!state || !status) {
        return session.loadError ? (
            <NoteText kind="error">{session.loadError}</NoteText>
        ) : (
            <div className="flex justify-center py-6">
                <Spinner />
            </div>
        );
    }

    const activeStep = step ?? defaultImportStep(status);
    const access = dataImportManageAccess(state.session.createdByUserId, context.viewer);
    const actions = dataImportActions(status, access);
    const domain = context.domain ?? state.session.domain;

    // Кнопки «Назад» и «Далее» стоят под длинным шагом: следующий шаг
    // показываем с начала, а не с середины.
    const goToStep = (next: DataImportStep) => {
        onStep(next);
        topRef.current?.scrollIntoView({ block: 'start' });
    };

    const confirmRollback = async () => {
        await session.run('rollback');
        setRollbackOpen(false);
    };

    return (
        // Отступ прокрутки — под прилипшую шапку страницы.
        <div ref={topRef} className="scroll-mt-16 space-y-3">
            <ImportHeader
                session={state.session}
                names={context.employees.names}
                onRefresh={session.refresh}
            />
            {access.reason && <NoteText kind="warning">{access.reason}</NoteText>}
            {session.actionError && <NoteText kind="error">{session.actionError}</NoteText>}
            {session.loadError && <NoteText kind="error">{session.loadError}</NoteText>}
            <ImportSteps step={activeStep} status={status} onChange={onStep} />
            {activeStep === 'file' && (
                <PreviewSlot
                    preview={preview}
                    columns={columns}
                    domain={domain}
                    atStart={status === 'uploaded'}
                    names={context.employees.names}
                    onOpenImport={onOpen}
                />
            )}
            {activeStep === 'duplicates' && (
                <DuplicatesCard
                    session={session}
                    actions={actions}
                    access={access}
                    domain={domain}
                    names={context.employees.names}
                    imports={imports}
                    writeForm={writeForm}
                />
            )}
            {activeStep === 'write' && (
                <WriteCard
                    session={session}
                    actions={actions}
                    employees={context.employees}
                    selfId={context.viewer.userId}
                    writeForm={writeForm}
                    check={check}
                    onRollback={() => setRollbackOpen(true)}
                />
            )}
            <ImportStepFooter step={activeStep} onStep={goToStep} onList={onList} />
            <RollbackDialog
                fileName={rollbackOpen ? state.session.fileName : null}
                pending={session.pending === 'rollback'}
                onConfirm={() => void confirmRollback()}
                onClose={() => setRollbackOpen(false)}
            />
        </div>
    );
};
