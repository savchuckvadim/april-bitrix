'use client';

import { Checkbox } from '@workspace/ui/components/checkbox';
import type { PlanCommonNormStayRow } from '../../lib/plan-common-norm-form.util';
import { PLAN_COMMON_NORM_TEXT } from '../../lib/plan-norms-now.texts';
import { normSinceShort } from '../../lib/plan-norms-now.util';
import { formatPlanDay, normValueText } from '../../lib/plan-norms-view.util';

const T = PLAN_COMMON_NORM_TEXT;

interface PlanCommonNormStaysListProps {
    rows: readonly PlanCommonNormStayRow[];
    /** id будущих версий, отмеченных «удалить». */
    remove: readonly string[];
    employeeName: (userId: number | null) => string;
    onToggle: (id: string) => void;
}

/**
 * «Останутся своими нормами:» — у кого своя личная норма начинается в ту
 * же дату или позже и продолжит действовать после общей: «Аида Асанова
 * (25 в месяц, с 01.02.2027)»; будущую можно отметить «удалить». Нет
 * таких — ничего.
 */
export const PlanCommonNormStaysList = ({
    rows,
    remove,
    employeeName,
    onToggle,
}: PlanCommonNormStaysListProps) => {
    if (!rows.length) return null;
    return (
        <div className="space-y-1">
            <p className="text-xs text-muted-foreground">{T.staysTitle}</p>
            <ul className="max-h-[20vh] space-y-1 overflow-auto">
                {rows.map(({ userId, norm, canRemove }) => {
                    const name = employeeName(userId);
                    return (
                        <li
                            key={norm.id}
                            className="flex flex-wrap items-center justify-between gap-2"
                        >
                            <span>
                                {name}{' '}
                                <span className="text-muted-foreground">
                                    {`(${normValueText(norm)}, ${normSinceShort(norm)})`}
                                </span>
                            </span>
                            {canRemove && (
                                <label className="flex items-center gap-1 text-xs">
                                    <Checkbox
                                        checked={remove.includes(norm.id)}
                                        onCheckedChange={() =>
                                            onToggle(norm.id)
                                        }
                                        aria-label={T.removeAria(
                                            name,
                                            formatPlanDay(norm.validFrom),
                                        )}
                                    />
                                    {T.remove}
                                </label>
                            )}
                        </li>
                    );
                })}
            </ul>
            <p className="text-xs text-muted-foreground">{T.staysHint}</p>
        </div>
    );
};
