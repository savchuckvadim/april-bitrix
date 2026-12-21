'use client';

import { useState } from 'react';
import { Button } from '@workspace/ui/components/button';
import { Checkbox } from '@workspace/ui/components/checkbox';
import { EVENT_TAGS_TEXT } from '../../../../consts/event-tags.const';
import {
    type EventTagRow,
    isSaleOnlyRow,
    isSaleSourceRow,
    saleSourceNeedsChoice,
    withSaleSource,
} from '../../../../lib/event-tags';

interface EventTagSaleSourceToggleProps {
    row: EventTagRow;
    onChange: (row: EventTagRow) => void;
}

/**
 * Отметка «Источник продажи» у признака: добавляет или убирает тип `sale`.
 * У признака «для всех событий» молча не ставится — он стал бы только
 * источником; сначала предупреждение и явный выбор.
 */
export const EventTagSaleSourceToggle = ({ row, onChange }: EventTagSaleSourceToggleProps) => {
    const [isAsking, setIsAsking] = useState(false);
    const isSource = isSaleSourceRow(row);
    // Выбрали события выше — вопрос снят сам: «Источник продажи» ставится как обычно.
    const showQuestion = isAsking && saleSourceNeedsChoice(row);

    const toggle = (next: boolean) => {
        if (next && saleSourceNeedsChoice(row)) {
            setIsAsking(true);
            return;
        }
        setIsAsking(false);
        onChange(withSaleSource(row, next));
    };

    return (
        <div className="space-y-1">
            <label className="flex items-center gap-1.5 text-sm">
                <Checkbox
                    checked={isSource}
                    onCheckedChange={checked => toggle(checked === true)}
                />
                {EVENT_TAGS_TEXT.saleSourceLabel}
            </label>
            {isSource && (
                <p className="text-xs text-muted-foreground">
                    {isSaleOnlyRow(row)
                        ? EVENT_TAGS_TEXT.saleOnlyHint
                        : EVENT_TAGS_TEXT.saleSourceHint}
                </p>
            )}
            {showQuestion && (
                <div
                    role="alert"
                    className="space-y-2 rounded-md border border-amber-500/50 bg-amber-500/10 p-2 text-xs"
                >
                    <p>{EVENT_TAGS_TEXT.saleAllEventsWarning}</p>
                    <div className="flex flex-wrap gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                                setIsAsking(false);
                                onChange(withSaleSource(row, true));
                            }}
                        >
                            {EVENT_TAGS_TEXT.saleOnlyConfirm}
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setIsAsking(false)}
                        >
                            {EVENT_TAGS_TEXT.saleCancel}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
};
