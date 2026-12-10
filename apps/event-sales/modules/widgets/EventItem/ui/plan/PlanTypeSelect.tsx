'use client';

import { FC } from 'react';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@workspace/ui/components/select';
import type { PlanTypeControlProps } from './plan-type-control';

/**
 * Тип планируемого события выпадающим списком — вид для схем, где важнее
 * тишина экрана, чем узнавание с первого взгляда (черта planTypeView:
 * 'select'). Как в «олдскульной» версии: «Не выбран», пока тип не задан.
 *
 * value НИКОГДА не undefined: иначе Radix начинает жизнь неуправляемым и
 * ругается, как только тип проставится (предвыбор, перенос).
 */
export const PlanTypeSelect: FC<PlanTypeControlProps> = ({
    items,
    value,
    onChange,
    labelId,
}) => (
    <Select value={value ?? ''} onValueChange={onChange}>
        <SelectTrigger
            size="sm"
            aria-labelledby={labelId}
            aria-label={labelId ? undefined : 'Тип события'}
            className="w-full cursor-pointer text-sm"
        >
            <SelectValue placeholder="Не выбран" />
        </SelectTrigger>
        <SelectContent>
            {items.map(item => (
                <SelectItem key={item.id} value={String(item.id)}>
                    {item.name}
                </SelectItem>
            ))}
        </SelectContent>
    </Select>
);
