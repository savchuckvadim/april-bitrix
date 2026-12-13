'use client';

import { SectionCard } from '@workspace/april-ui';
import {
    DATA_IMPORT_TEXT,
    hasWriteStarted,
    isDuplicatesActive,
    writeStartKind,
    type DataImportActions,
    type DataImportListItem,
    type DataImportManageAccess,
} from '@/modules/entities/data-import';
import {
    companyDecision,
    type DataImportSessionResult,
    type WriteFormResult,
} from '@/modules/feature/data-import';
import { ActionButton } from '../common/ActionButton';
import { NoteText } from '../common/NoteText';
import { ProgressLine } from '../common/ProgressLine';
import { DuplicatesList } from './DuplicatesList';
import { DuplicatesSummary } from './DuplicatesSummary';

interface DuplicatesCardProps {
    session: DataImportSessionResult;
    actions: DataImportActions;
    access: DataImportManageAccess;
    domain: string;
    names: ReadonlyMap<string, string>;
    imports: readonly DataImportListItem[];
    writeForm: WriteFormResult;
}

const T = DATA_IMPORT_TEXT.duplicates;

/**
 * Шаг 2: проверка дублей. Кнопка запуска → ход (проценты и штуки, по WS, с
 * запасным опросом) → итог и список совпадений. Пока запись не запускали,
 * у каждой компании с совпадением можно выбрать своё решение и видно, в
 * какую компанию портала её допишут.
 */
export const DuplicatesCard = ({
    session,
    actions,
    access,
    domain,
    names,
    imports,
    writeForm,
}: DuplicatesCardProps) => {
    const { state, pending } = session;
    if (!state) return null;
    const { status, duplicates: summary, error } = state.session;
    const active = isDuplicatesActive(status);
    const canDecide = access.allowed && writeStartKind(status) !== null;

    return (
        <SectionCard title={T.title} description={T.description}>
            <div className="space-y-3">
                {active && (
                    <ProgressLine
                        label={
                            status === 'duplicates_queued'
                                ? T.queued
                                : `${T.running}: ${T.phases[state.progress?.phase ?? 'search']}`
                        }
                        percent={state.progress?.percent ?? 0}
                        done={state.progress?.done}
                        total={state.progress?.total}
                    />
                )}
                {status === 'duplicates_failed' && <NoteText kind="error">{error ?? T.failed}</NoteText>}
                {status === 'cancelled' && <NoteText kind="warning">{T.cancelled}</NoteText>}
                <div className="flex flex-wrap items-center gap-2">
                    {actions.startDuplicates && (
                        <ActionButton pending={pending === 'duplicates'} onClick={() => void session.run('duplicates')}>
                            {T.start}
                        </ActionButton>
                    )}
                    {actions.restartDuplicates && (
                        <ActionButton
                            variant="outline"
                            pending={pending === 'duplicates-again'}
                            onClick={() => void session.run('duplicates-again')}
                        >
                            {T.restart}
                        </ActionButton>
                    )}
                    {actions.cancel && active && (
                        <ActionButton variant="outline" pending={pending === 'cancel'} onClick={() => void session.run('cancel')}>
                            {T.stop}
                        </ActionButton>
                    )}
                </div>
                {access.allowed && hasWriteStarted(status) && <NoteText>{T.restartLocked}</NoteText>}
                {summary && <DuplicatesSummary summary={summary} imports={imports} />}
                {state.duplicates && (
                    <DuplicatesList
                        page={state.duplicates}
                        pageNumber={session.page}
                        loading={session.loading}
                        domain={domain}
                        names={names}
                        decisionOf={
                            canDecide
                                ? company =>
                                      // Дописать некуда (null) — запись считает компанию новой.
                                      companyDecision(writeForm.form, company.groupKey, company.mergeTarget !== null)
                                : null
                        }
                        onAction={writeForm.setOverride}
                        onPageChange={session.setPage}
                    />
                )}
            </div>
        </SectionCard>
    );
};
