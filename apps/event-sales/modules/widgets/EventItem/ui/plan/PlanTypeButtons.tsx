'use client';

import { FC, KeyboardEvent, useRef } from 'react';
import { cn } from '@workspace/ui/lib/utils';
import { getPlanTypeMeta } from '../../lib/plan-type-catalog';
import { nextRadioIndex, radioTabStop } from '../../lib/radio-group-keys';
import type { PlanTypeControlProps } from './plan-type-control';

/**
 * Тип планируемого события крупными кнопками-плитками (черта planTypeView:
 * 'buttons').
 *
 * Без иконок и без цвета типа: тема намеренно тихая, тип читается по
 * названию. Выбранная плитка залита, остальные — светлые. Две колонки — без
 * контейнерных запросов: старые Windows (Chrome 99–104) их не знают.
 *
 * Клавиатура — как у ARIA radiogroup (lib/radio-group-keys.ts): в Tab-порядке
 * одна плитка, стрелки и Home/End двигают выбор и фокус.
 */
export const PlanTypeButtons: FC<PlanTypeControlProps> = ({
    items,
    value,
    onChange,
    labelId,
}) => {
    const buttons = useRef<(HTMLButtonElement | null)[]>([]);
    const selectedIndex = items.findIndex(item => String(item.id) === value);
    const tabStop = radioTabStop(selectedIndex, items.length);

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const next = nextRadioIndex(event.key, selectedIndex, items.length);
        const item = next === null ? undefined : items[next];
        if (next === null || !item) return;
        event.preventDefault();
        onChange(String(item.id));
        buttons.current[next]?.focus();
    };

    return (
        <div
            role="radiogroup"
            aria-labelledby={labelId}
            aria-label={labelId ? undefined : 'Тип события'}
            className="grid grid-cols-2 gap-1.5"
            onKeyDown={onKeyDown}
        >
            {items.map((item, index) => {
                const selected = index === selectedIndex;
                return (
                    <button
                        key={item.id}
                        ref={node => {
                            buttons.current[index] = node;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        tabIndex={index === tabStop ? 0 : -1}
                        title={getPlanTypeMeta(item.code).hint}
                        onClick={() => onChange(String(item.id))}
                        className={cn(
                            'min-h-9 cursor-pointer rounded-md px-2 py-1.5 text-sm leading-tight transition-colors',
                            selected
                                ? 'bg-primary font-semibold text-primary-foreground'
                                : 'bg-muted text-foreground hover:bg-accent',
                        )}
                    >
                        {item.name}
                    </button>
                );
            })}
        </div>
    );
};
