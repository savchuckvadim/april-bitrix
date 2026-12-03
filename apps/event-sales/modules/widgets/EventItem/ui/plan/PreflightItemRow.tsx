'use client';

import { FC } from 'react';
import { Check } from 'lucide-react';
import { Label } from '@workspace/ui/components/label';
import type { PreflightItem } from '@/modules/processes/event/lib/send-preflight';
import { PreflightItemControl } from './PreflightItemControl';

interface PreflightItemRowProps {
    item: PreflightItem;
    /** Пункт уже заполнен — галочка вместо красной точки, пункт на месте. */
    isDone: boolean;
}

/** Пункт окна «Осталось заполнить»: подпись, подсказка и родной контрол. */
export const PreflightItemRow: FC<PreflightItemRowProps> = ({
    item,
    isDone,
}) => (
    <div className="min-w-0 space-y-1.5">
        <Label>
            {item.label}
            {isDone ? (
                <Check
                    aria-label="заполнено"
                    className="ml-1 inline size-3.5 text-success"
                />
            ) : (
                <span aria-hidden className="ml-0.5 text-destructive">
                    •
                </span>
            )}
        </Label>
        {/*
            Подсказка НЕ размонтируется при закрытии пункта — только гаснет.
            Исчезнувшая строка меняла высоту окна прямо под курсором: клик по
            «Изменить цвет» дёргал окно в момент нажатия.
        */}
        {item.hint && (
            <p
                className={
                    isDone
                        ? 'text-xs text-muted-foreground/50'
                        : 'text-xs text-muted-foreground'
                }
            >
                {item.hint}
            </p>
        )}
        <PreflightItemControl kind={item.kind} />
    </div>
);
