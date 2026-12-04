'use client';

import { FC, useId } from 'react';
import { Label } from '@workspace/ui/components/label';
import {
    RadioGroup,
    RadioGroupItem,
} from '@workspace/ui/components/radio-group';
import { TONE_TEXT } from '@workspace/april-ui';
import { cn } from '@workspace/ui/lib/utils';
import type { EventPlanCall } from '@/modules/entities/EventPlan';
import { getPlanTypeMeta } from '../../lib/plan-type-catalog';

interface PlanTypeRadioProps {
    items: EventPlanCall[];
    value: string | undefined;
    onChange: (value: string) => void;
    /**
     * Компактно — для окна «Осталось заполнить»: без своей подписи (её даёт
     * пункт окна), варианты в две колонки, а в тесной колонке окна — в одну
     * (запрос по ширине колонки окна, `@container`). В колонке плана —
     * столбиком.
     */
    compact?: boolean;
}

/**
 * Выбор типа планируемого события списком, а не выпадашкой.
 *
 * Так все типы видны сразу и различаются цветом и эмодзи — менеджер выбирает
 * узнаванием, а не чтением. Раскладка повторяет симулятор процесса, где эта
 * подача уже отработана.
 *
 * id вариантов — свои у каждого экземпляра: при открытом окне «Осталось
 * заполнить» контрол на экране дважды (колонка плана и окно), и подпись в
 * окне иначе указывала бы на вариант в колонке под окном.
 */
export const PlanTypeRadio: FC<PlanTypeRadioProps> = ({
    items,
    value,
    onChange,
    compact = false,
}) => {
    const groupId = useId();

    return (
        <div className="space-y-1.5">
            {!compact && (
                <Label className="text-xs font-semibold">Тип события</Label>
            )}
            {/* value НИКОГДА не undefined: с ним Radix начинает жизнь
                неуправляемым и ругается «changing from uncontrolled to
                controlled», как только тип проставится (предвыбор, перенос). */}
            <RadioGroup
                value={value ?? ''}
                onValueChange={onChange}
                className={
                    compact
                        ? 'grid-cols-1 gap-x-3 gap-y-1.5 @[17rem]:grid-cols-2'
                        : 'space-y-1'
                }
            >
                {items.map(item => {
                    const meta = getPlanTypeMeta(item.code);
                    const Icon = meta.icon;
                    const id = `${groupId}-plan-type-${item.id}`;

                    return (
                        <div
                            key={item.id}
                            className={cn(
                                'flex items-center gap-2',
                                compact && 'min-w-0',
                            )}
                        >
                            <RadioGroupItem
                                id={id}
                                value={String(item.id)}
                                className="cursor-pointer"
                            />
                            <Label
                                htmlFor={id}
                                title={meta.hint}
                                className="flex cursor-pointer items-center gap-1.5 text-xs font-normal"
                            >
                                <Icon
                                    aria-hidden
                                    className={cn(
                                        'size-4 shrink-0',
                                        TONE_TEXT[meta.tone],
                                    )}
                                />
                                {item.name}
                            </Label>
                        </div>
                    );
                })}
            </RadioGroup>
        </div>
    );
};
