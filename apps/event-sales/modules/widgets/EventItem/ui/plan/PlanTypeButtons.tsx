'use client';

import { FC } from 'react';
import { cn } from '@workspace/ui/lib/utils';
import { getPlanTypeMeta } from '../../lib/plan-type-catalog';
import type { PlanTypeControlProps } from './plan-type-control';

/**
 * Тип планируемого события крупными кнопками-плитками — вид для схем
 * «как часть Битрикса» (черта planTypeView: 'buttons').
 *
 * Без иконок и без цвета типа: тема намеренно тихая, тип читается по
 * названию. Выбранная плитка залита, остальные — светлые. Две колонки — без
 * контейнерных запросов: старые Windows (Chrome 99–104) их не знают.
 */
export const PlanTypeButtons: FC<PlanTypeControlProps> = ({
    items,
    value,
    onChange,
    labelId,
}) => (
    <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-label={labelId ? undefined : 'Тип события'}
        className="grid grid-cols-2 gap-1.5"
    >
        {items.map(item => {
            const selected = String(item.id) === value;
            return (
                <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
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
