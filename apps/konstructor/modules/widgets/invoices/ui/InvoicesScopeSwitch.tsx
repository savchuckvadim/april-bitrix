'use client';

import { Tabs, TabsList, TabsTrigger } from '@workspace/ui/components/tabs';
import type { InvoicesScope } from '../lib/group-invoices.util';

export interface InvoicesScopeSwitchProps {
    scope: InvoicesScope;
    onChange: (scope: InvoicesScope) => void;
}

/** Переключатель «Текущий вариант / Все». */
export const InvoicesScopeSwitch = ({ scope, onChange }: InvoicesScopeSwitchProps) => (
    <Tabs value={scope} onValueChange={value => onChange(value === 'current' ? 'current' : 'all')}>
        <TabsList>
            <TabsTrigger value="current">Текущий вариант</TabsTrigger>
            <TabsTrigger value="all">Все</TabsTrigger>
        </TabsList>
    </Tabs>
);
