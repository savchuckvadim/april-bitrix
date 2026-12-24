'use client';

import { CircleHelp } from 'lucide-react';
import { HintTooltip } from '@workspace/april-ui';
import { Checkbox } from '@workspace/ui/components/checkbox';
import { SETS_CHOICE_HINT } from '../lib/invoice-sets-choice.util';
import { useInvoiceIssueContext } from '../model/invoice-issue-context';

/**
 * Какие наборы выставить: основной и наборы для сравнения отметками (пустые
 * недоступны). Наборов для сравнения нет — выбирать не из чего, блока нет.
 */
export const InvoiceIssueSetPicker = () => {
    const { sets } = useInvoiceIssueContext();

    if (!sets.isVisible) return null;

    return (
        <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 flex items-center gap-1 text-xs text-muted-foreground">
                Выставить по наборам
                <HintTooltip title={SETS_CHOICE_HINT.title} lines={SETS_CHOICE_HINT.lines} align="end">
                    <button type="button" aria-label="Что такое наборы" className="rounded-sm hover:text-foreground">
                        <CircleHelp aria-hidden className="size-3.5" />
                    </button>
                </HintTooltip>
            </legend>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Checkbox checked={sets.includeGeneral} onCheckedChange={next => sets.setGeneral(next === true)} />
                {sets.generalTitle}
            </label>
            {sets.items.map(item => (
                <label
                    key={item.id}
                    className="flex cursor-pointer items-center gap-2 text-sm aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                    aria-disabled={item.disabled}
                >
                    <Checkbox
                        checked={item.checked}
                        disabled={item.disabled}
                        onCheckedChange={() => sets.toggleAlternative(item.id)}
                    />
                    {item.title}
                    {item.disabled ? <span className="text-xs text-muted-foreground">(пустой)</span> : null}
                </label>
            ))}
        </fieldset>
    );
};
