'use client';

import { FC, useId, useState } from 'react';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';
import { cn } from '@workspace/ui/lib/utils';
import type { PurchaseDateView } from '../lib/hooks/use-purchase-signals';

interface PurchaseDateInputProps {
    date: PurchaseDateView;
    /**
     * Подпись слева от поля, в одну строку — компактный отчёт о презентации
     * (10.12.2026: «Оплачено до» и «Договор до» в одну строку). По
     * умолчанию — подпись над полем, как в карточке полей клиента.
     */
    inline?: boolean;
}

/**
 * Одна дата карточки: подпись и поле.
 *
 * Черновик живёт здесь: клавиатурный ввод даёт промежуточные значения
 * («0002-…», пустую строку при стирании), и писать их в CRM на каждый
 * символ значило затирать дату мусором. Пишем по уходу с поля, и только
 * если значение реально изменилось.
 */
export const PurchaseDateInput: FC<PurchaseDateInputProps> = ({
    date,
    inline = false,
}) => {
    const id = useId();
    const [draft, setDraft] = useState<string | null>(null);

    const commit = () => {
        if (draft !== null && draft !== '' && draft !== date.value) {
            date.setValue(draft);
        }
    };

    return (
        <div
            className={cn(
                inline ? 'flex min-w-0 items-center gap-1.5' : 'space-y-1',
                !inline && date.wide && 'col-span-2',
            )}
        >
            <Label
                htmlFor={id}
                className="shrink-0 text-xs text-muted-foreground"
            >
                {date.label}
            </Label>
            <Input
                id={id}
                type="date"
                value={draft ?? date.value}
                onChange={event => setDraft(event.target.value)}
                onBlur={commit}
                className={cn('h-7 text-xs', inline && 'min-w-0 flex-1')}
            />
        </div>
    );
};
