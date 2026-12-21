'use client';

import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import type { ComplectVariantsState } from '../hooks/use-complect-variants';

export interface ComplectVariantCreateFormProps {
    variants: ComplectVariantsState;
}

/** Название и кнопка: текущая сборка копируется в отдельный вариант. */
export const ComplectVariantCreateForm = ({ variants }: ComplectVariantCreateFormProps) => (
    <div className="flex flex-wrap items-center gap-2">
        <Input
            className="h-8 w-48 text-sm"
            placeholder="Название варианта"
            aria-label="Название варианта"
            value={variants.newTitle}
            disabled={variants.isBusy}
            onChange={event => variants.setNewTitle(event.target.value)}
        />
        <Button
            size="sm"
            variant="outline"
            disabled={variants.isBusy}
            title={
                variants.openVariantSmartId === null
                    ? 'Сборка не относится ни к одному варианту: она сохранится как вариант'
                    : 'Текущая сборка сохранится отдельным вариантом'
            }
            onClick={() => void variants.create()}
        >
            {variants.openVariantSmartId === null
                ? 'Сохранить сборку как вариант'
                : 'Создать копию варианта'}
        </Button>
    </div>
);
