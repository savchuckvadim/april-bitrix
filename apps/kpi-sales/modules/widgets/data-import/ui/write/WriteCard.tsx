'use client';

import { useState } from 'react';
import { SectionCard } from '@workspace/april-ui';
import {
    DATA_IMPORT_TEXT,
    isRollbackActive,
    isWriteActive,
    validateWriteForm,
    writePreflightItems,
    writeStartKind,
    type DataImportActions,
    type DataImportWriteStartKind,
} from '@/modules/entities/data-import';
import type {
    DataImportEmployees,
    DataImportPreflightResult,
    DataImportSessionResult,
    WriteFormResult,
} from '@/modules/feature/data-import';
import { ActionButton } from '../common/ActionButton';
import { NoteText } from '../common/NoteText';
import { TextList } from '../common/TextList';
import { RollbackSummary } from './RollbackSummary';
import { WriteForm } from './WriteForm';
import { WriteProgress } from './WriteProgress';
import { WriteSummary } from './WriteSummary';

interface WriteCardProps {
    session: DataImportSessionResult;
    actions: DataImportActions;
    employees: DataImportEmployees;
    /** Bitrix-id того, кто открыл страницу, — для «Выбрать себя». */
    selfId: string;
    writeForm: WriteFormResult;
    /** Проверка полей портала до запуска записи. */
    check: DataImportPreflightResult;
    onRollback: () => void;
}

const T = DATA_IMPORT_TEXT.write;

const START_LABEL: Readonly<Record<DataImportWriteStartKind, string>> = {
    start: T.start,
    resume: T.resume,
    again: T.again,
};

/**
 * Шаг 3: запись в Битрикс. До проверки дублей — подсказка; потом выбор и
 * запуск; во время записи — ход и «Остановить»; после — итог и «Откатить».
 * Замечания preflight (какие колонки пропустятся) — до кнопки запуска: до
 * запуска из проверки, после — из ответа запуска и из итога записи.
 */
export const WriteCard = ({
    session,
    actions,
    employees,
    selfId,
    writeForm,
    check,
    onRollback,
}: WriteCardProps) => {
    const [formError, setFormError] = useState<string | null>(null);
    const { state, pending } = session;
    if (!state) return null;
    const { status, error } = state.session;
    const { progress, summary, rollback } = state.write;
    const kind = writeStartKind(status);
    const running = isWriteActive(status) || isRollbackActive(status);
    const preflight = writePreflightItems({
        started: session.preflight,
        beforeStart: check.warnings,
        canStart: kind !== null,
        summary: summary?.preflightWarnings,
    });
    const checking = kind !== null && !session.preflight.length;
    const locked = kind === null && !running && !summary && !rollback;

    const start = () => {
        const invalid = validateWriteForm(writeForm.form);
        setFormError(invalid);
        if (!invalid) void session.startWrite(writeForm.form);
    };

    return (
        <SectionCard title={T.title} description={T.description}>
            <div className="space-y-3">
                {locked && <NoteText>{T.locked}</NoteText>}
                {running && <WriteProgress status={status} progress={progress} />}
                {status === 'write_failed' && <NoteText kind="error">{error ?? T.writeFailed}</NoteText>}
                {status === 'write_cancelled' && <NoteText kind="warning">{T.stopped}</NoteText>}
                {status === 'rollback_failed' && error && <NoteText kind="error">{error}</NoteText>}
                {checking && check.loading && <NoteText>{T.preflightChecking}</NoteText>}
                {checking && check.error && <NoteText kind="warning">{check.error}</NoteText>}
                <TextList title={T.preflight} note={T.preflightNote} items={preflight} tone="warning" />
                {actions.startWrite && kind && (
                    <>
                        <WriteForm
                            writeForm={writeForm}
                            employees={employees}
                            selfId={selfId}
                            disabled={pending !== null}
                        />
                        <ActionButton pending={pending === 'write'} onClick={start}>
                            {START_LABEL[kind]}
                        </ActionButton>
                        {formError && <NoteText kind="error">{formError}</NoteText>}
                    </>
                )}
                <div className="flex flex-wrap gap-2">
                    {actions.cancel && isWriteActive(status) && (
                        <ActionButton variant="outline" pending={pending === 'cancel'} onClick={() => void session.run('cancel')}>
                            {T.stop}
                        </ActionButton>
                    )}
                    {actions.rollback && (
                        <ActionButton variant="destructive" onClick={onRollback}>
                            {DATA_IMPORT_TEXT.rollback.button}
                        </ActionButton>
                    )}
                </div>
                {summary && <WriteSummary summary={summary} />}
                {rollback && <RollbackSummary summary={rollback} />}
            </div>
        </SectionCard>
    );
};
