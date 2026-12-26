'use client';

import type { ReactNode } from 'react';
import { ScreenHeader } from '@/modules/shared';
import { InvoicesBackButton } from './InvoicesBackButton';

export interface InvoicesHeaderProps {
    /** Место под кнопки действий справа («Выставить счёт» появится здесь). */
    actions?: ReactNode;
    /** На портале есть варианты комплекта: описание говорит о них. */
    hasVariantSmart: boolean;
}

/** Заголовок вкладки «Счета»: действия и возврат к сборке справа. */
export const InvoicesHeader = ({ actions, hasVariantSmart }: InvoicesHeaderProps) => (
    <ScreenHeader
        title="Счета"
        description={
            hasVariantSmart
                ? 'Все выставленные счета сделки по вариантам комплекта: статус оплаты, актуальность состава и действия.'
                : 'Все выставленные счета сделки: статус оплаты, актуальность состава и действия.'
        }
        actions={
            <>
                {actions}
                <InvoicesBackButton />
            </>
        }
    />
);
