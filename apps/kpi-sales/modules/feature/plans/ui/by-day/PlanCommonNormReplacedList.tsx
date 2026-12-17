'use client';

import { Checkbox } from '@workspace/ui/components/checkbox';
import type { PlanCommonNormReplacedRow } from '../../lib/plan-common-norm-form.util';
import { PLAN_COMMON_NORM_TEXT } from '../../lib/plan-norms-now.texts';
import { normSinceShort } from '../../lib/plan-norms-now.util';
import { normValueText } from '../../lib/plan-norms-view.util';

const T = PLAN_COMMON_NORM_TEXT;

interface PlanCommonNormReplacedListProps {
    /** Дата общей нормы для заголовка — «01.12.2026». */
    date: string;
    rows: readonly PlanCommonNormReplacedRow[];
    /** Отмеченные «оставить исключением». */
    keep: readonly number[];
    employeeName: (userId: number | null) => string;
    onToggle: (userId: number) => void;
}

/**
 * «С 01.12.2026 эта норма заменит личные нормы:» — по сотруднику с его
 * нормой и галочкой «оставить исключением»; заменять некого — так и
 * пишем.
 */
export const PlanCommonNormReplacedList = ({
    date,
    rows,
    keep,
    employeeName,
    onToggle,
}: PlanCommonNormReplacedListProps) => (
    <div className="space-y-1">
        <p className="text-xs text-muted-foreground">
            {rows.length ? T.previewTitle(date) : T.previewNone(date)}
        </p>
        {rows.length > 0 && (
            <ul className="max-h-[30vh] space-y-1 overflow-auto">
                {rows.map(({ userId, norm }) => {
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
                            <label className="flex items-center gap-1 text-xs">
                                <Checkbox
                                    checked={keep.includes(userId)}
                                    onCheckedChange={() => onToggle(userId)}
                                    aria-label={T.keepAria(name)}
                                />
                                {T.keep}
                            </label>
                        </li>
                    );
                })}
            </ul>
        )}
        {rows.length > 0 && (
            <p className="text-xs text-muted-foreground">{T.keepHint}</p>
        )}
    </div>
);
