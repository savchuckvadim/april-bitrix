'use client';

import { FC } from 'react';
import { GlassDialog } from '@workspace/april-ui/surfaces';
import {
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import { Button } from '@workspace/ui/components/button';
import { useKpiRecordTagsEdit } from '../lib/hooks/use-kpi-record-tags-edit';
import { kpiTagsDialogState } from '../lib/kpi-record-tags-dialog';
import { KPI_TAGS_TEXT as TEXT } from '../lib/kpi-record-tags-texts';
import { KpiRecordTagsForm } from './KpiRecordTagsForm';

interface KpiRecordTagsDialogProps {
    /** ID строки «ОП История». */
    historyElementId: number;
    open: boolean;
    onClose: () => void;
}

const NOTE = 'rounded-md border border-border bg-muted px-2 py-1.5 text-xs';
const PRIMARY = 'bg-action text-action-foreground hover:bg-action/90';

/**
 * Окно «Изменить признаки» уже отправленного отчёта: что можно отметить,
 * кем правите и до какого срока. Ошибки — словами сервера; «признаки уже
 * изменили» — обновить; частичная запись — «Сохранить ещё раз» тем же
 * запросом; в режиме «Работать как» — только посмотреть.
 */
export const KpiRecordTagsDialog: FC<KpiRecordTagsDialogProps> = ({
    historyElementId,
    open,
    onClose,
}) => {
    const edit = useKpiRecordTagsEdit(historyElementId, open);
    const { view, phase, error, result } = edit;
    const ui = kpiTagsDialogState(edit);

    return (
        <GlassDialog
            open={open}
            onOpenChange={next => {
                if (!next) onClose();
            }}
            size="sm"
            intensity="soft"
            cardClassName="gap-3"
        >
            <DialogHeader>
                <DialogTitle>{TEXT.title}</DialogTitle>
                <DialogDescription>{TEXT.description}</DialogDescription>
            </DialogHeader>

            {phase === 'loading' && (
                <p className="text-sm text-muted-foreground">{TEXT.loading}</p>
            )}

            {view && phase !== 'loading' && (
                <>
                    {ui.meta && (
                        <p className="text-xs text-muted-foreground">{ui.meta}</p>
                    )}
                    {!view.editable && view.reason && (
                        <p className={NOTE}>{view.reason}</p>
                    )}
                    {view.editable && edit.isImpersonation && (
                        <p className={NOTE}>{TEXT.impersonation}</p>
                    )}
                    <KpiRecordTagsForm
                        view={view}
                        edit={edit}
                        readOnly={ui.readOnly}
                    />
                </>
            )}

            {error && (
                <div className="space-y-2 rounded-md border border-destructive/40 bg-destructive/10 px-2 py-1.5 text-xs">
                    <p>{error.text}</p>
                    {error.action && (
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={ui.isBusy}
                            onClick={
                                // Повтор сохранения — тем же запросом; упало
                                // чтение (записи на экране нет) — перечитать.
                                error.action === 'retry' && view
                                    ? edit.saveAgain
                                    : edit.reload
                            }
                        >
                            {error.action === 'reload' ? TEXT.reload : TEXT.retry}
                        </Button>
                    )}
                </div>
            )}

            {result && (
                <div className={`space-y-1 ${NOTE}`}>
                    {phase === 'saved' && <p>{TEXT.saved}</p>}
                    {result.notice && <p>{result.notice}</p>}
                </div>
            )}

            <div className="mt-1 flex justify-end gap-2">
                <Button variant="outline" onClick={onClose}>
                    {phase === 'saved' ? TEXT.close : TEXT.cancel}
                </Button>
                {ui.isPartial && (
                    <Button
                        className={PRIMARY}
                        disabled={ui.isBusy || edit.isImpersonation}
                        onClick={edit.saveAgain}
                    >
                        {phase === 'saving' ? TEXT.saving : TEXT.saveAgain}
                    </Button>
                )}
                {!ui.isPartial && phase !== 'saved' && (
                    <Button
                        className={PRIMARY}
                        disabled={!ui.canSave}
                        title={ui.saveHint ?? undefined}
                        onClick={edit.save}
                    >
                        {phase === 'saving' ? TEXT.saving : TEXT.save}
                    </Button>
                )}
            </div>
        </GlassDialog>
    );
};
