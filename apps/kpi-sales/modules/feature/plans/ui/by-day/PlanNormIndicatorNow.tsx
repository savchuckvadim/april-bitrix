'use client';

import { Button } from '@workspace/ui/components/button';
import type { PlanCommonNormInitial } from '../../lib/plan-common-norm-form.util';
import { PLAN_NORMS_NOW_TEXT } from '../../lib/plan-norms-now.texts';
import {
    withoutNormText,
    type PlanNormIndicatorNow as PlanNormIndicatorNowView,
} from '../../lib/plan-norms-now.util';
import { canEditNormGroup } from '../../lib/plan-norms-view.util';
import { PlanNormFutureLine } from './PlanNormFutureLine';
import { PlanNormNowLine } from './PlanNormNowLine';
import { PlanNormSameForAllHint } from './PlanNormSameForAllHint';

const T = PLAN_NORMS_NOW_TEXT;

interface PlanNormIndicatorNowProps {
    view: PlanNormIndicatorNowView;
    /** Название показателя на портале. */
    name: string;
    /** Имя сотрудника; null — «Все сотрудники». */
    employeeName: (userId: number | null) => string;
    /** Можно задавать нормы «для всех» — удалять будущую общую. */
    allowCommon: boolean;
    /**
     * Есть «Одна норма для всех» и подсказка «сделать одной нормой»: право
     * на норму для всех и сервер, который умеет предпросмотр.
     */
    canApplyCommon: boolean;
    busy: boolean;
    /** Открыть «Одну норму для всех»; initial — значение и срок подсказки. */
    onApplyCommon: (code: string, initial?: PlanCommonNormInitial) => void;
    onDelete: (id: string) => void;
}

/**
 * Показатель в основном списке норм — только то, что действует сейчас:
 * норма «для всех» одной строкой и под ней «Исключения» (своя личная
 * сегодня важнее); общей нет — действующие личные нормы и кто без нормы.
 * Будущие версии — короткой строкой с «Удалить». У всех одна и та же
 * личная норма — над списком подсказка «сделать одной нормой для всех».
 */
export const PlanNormIndicatorNow = ({
    view,
    name,
    employeeName,
    allowCommon,
    canApplyCommon,
    busy,
    onApplyCommon,
    onDelete,
}: PlanNormIndicatorNowProps) => (
    <section className="space-y-1 border-t pt-2 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-medium">{name}</h4>
            {canApplyCommon && (
                <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    disabled={busy}
                    title={T.applyCommonHint}
                    onClick={() => onApplyCommon(view.code)}
                >
                    {T.applyCommon}
                </Button>
            )}
        </div>
        {canApplyCommon && view.suggestion && (
            <PlanNormSameForAllHint
                suggestion={view.suggestion}
                busy={busy}
                onApply={({ value, unit }) =>
                    onApplyCommon(view.code, { value, unit })
                }
            />
        )}
        {view.common && (
            <ul>
                <PlanNormNowLine who={T.allEmployees} norm={view.common} />
            </ul>
        )}
        {view.common && view.personal.length > 0 && (
            <p className="text-xs text-muted-foreground" title={T.exceptionsHint}>
                {T.exceptions}
            </p>
        )}
        {view.personal.length > 0 && (
            <ul className={view.common ? 'pl-4' : undefined}>
                {view.personal.map(norm => (
                    <PlanNormNowLine
                        key={norm.id}
                        who={employeeName(norm.userId)}
                        norm={norm}
                    />
                ))}
            </ul>
        )}
        {!view.common && view.withoutNorm.length > 0 && (
            <p className="text-xs text-muted-foreground">
                {withoutNormText(
                    view.withoutNorm.map(userId => employeeName(userId)),
                )}
            </p>
        )}
        {view.future.length > 0 && (
            <ul>
                {view.future.map(norm => (
                    <PlanNormFutureLine
                        key={norm.id}
                        norm={norm}
                        who={
                            norm.userId === null
                                ? T.forAll
                                : employeeName(norm.userId)
                        }
                        canDelete={canEditNormGroup(norm, allowCommon)}
                        busy={busy}
                        onDelete={onDelete}
                    />
                ))}
            </ul>
        )}
    </section>
);
