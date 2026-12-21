import type { KpiSheetOutcome } from '../../../lib/kpi-sheet-actions-view';

const TONE_CLASS: Readonly<Record<KpiSheetOutcome['tone'], string>> = {
    ok: 'text-sm text-success',
    warning: 'text-sm text-warning',
    error: 'text-sm text-destructive',
};

/** Итог действия: текст в цвет исхода, подробности и предупреждения по настройкам. */
export const KpiSheetOutcomeView = ({
    outcome,
}: {
    outcome: KpiSheetOutcome;
}) => (
    <div className="space-y-0.5">
        <p className={TONE_CLASS[outcome.tone]}>{outcome.text}</p>
        {outcome.details.length > 0 && (
            <p className="text-xs text-muted-foreground">
                {outcome.details.join(' · ')}
            </p>
        )}
        {outcome.notes.map(note => (
            <p key={note} className="text-xs text-warning">
                {note}
            </p>
        ))}
    </div>
);
