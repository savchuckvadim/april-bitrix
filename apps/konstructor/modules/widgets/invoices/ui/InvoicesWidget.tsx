'use client';

import type { ReactNode } from 'react';
import { FileText } from 'lucide-react';
import { EmptyState } from '@workspace/april-ui/feedback';
import { Button } from '@workspace/ui/components/button';
import { useInvoicesScreen } from '../hooks/use-invoices-screen';
import { InvoiceConfirmDialog } from '../invoice-confirm';
import { InvoicePayLinkDialog } from '../invoice-pay-link';
import { InvoiceGroupSection } from '../invoices-group';
import { InvoicesSummary } from '../invoices-summary';
import { InvoicesHeader } from './InvoicesHeader';
import { InvoicesPlaceholder } from './InvoicesPlaceholder';
import { InvoicesProviderFilter } from './InvoicesProviderFilter';
import { InvoicesScopeSwitch } from './InvoicesScopeSwitch';
import { InvoicesSkeleton } from './InvoicesSkeleton';

export interface InvoicesWidgetProps {
    /** Слот шапки виджета: кнопки действий справа от заголовка. */
    actions?: ReactNode;
}

/**
 * Вкладка «Счета»: все выданные счета сделки, сгруппированные по вариантам
 * комплекта, с итогом, статусом оплаты и действиями. Один запрос списка на
 * вход во вкладку.
 */
export const InvoicesWidget = ({ actions }: InvoicesWidgetProps) => {
    const screen = useInvoicesScreen();
    const placeholder = { actions, hasVariantSmart: screen.hasVariantSmart };

    if (!screen.hasDeal) {
        return (
            <InvoicesPlaceholder {...placeholder}>
                <EmptyState
                    layout="section"
                    icon={FileText}
                    title="Нет сделки"
                    description="Счета берутся из журнала сделки: откройте конструктор из сделки."
                />
            </InvoicesPlaceholder>
        );
    }
    if (screen.status === 'loading') return <InvoicesSkeleton />;
    if (screen.status === 'error') {
        return (
            <InvoicesPlaceholder {...placeholder}>
                <EmptyState
                    layout="section"
                    icon={FileText}
                    tone="warning"
                    title="Счета не загружены"
                    description={screen.error ?? 'Проверьте соединение и повторите.'}
                    actions={<Button onClick={() => void screen.reload()}>Повторить</Button>}
                />
            </InvoicesPlaceholder>
        );
    }
    if (screen.isEmpty) {
        return (
            <InvoicesPlaceholder {...placeholder}>
                <EmptyState layout="section" icon={FileText} title="Счетов по сделке пока нет" />
            </InvoicesPlaceholder>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <InvoicesHeader
                hasVariantSmart={screen.hasVariantSmart}
                actions={
                    <>
                        {screen.providerFilter.isVisible ? (
                            <InvoicesProviderFilter
                                value={screen.providerFilter.value}
                                options={screen.providerFilter.options}
                                onChange={screen.providerFilter.set}
                            />
                        ) : null}
                        {screen.canSwitchScope ? (
                            <InvoicesScopeSwitch scope={screen.scope} onChange={screen.setScope} />
                        ) : null}
                        {actions}
                    </>
                }
            />
            <InvoicesSummary summary={screen.summary} />
            {screen.isScopeEmpty ? <p className="text-sm text-muted-foreground">{screen.emptyNote}</p> : null}
            {screen.groups.map(group => (
                <InvoiceGroupSection
                    key={group.key}
                    group={group}
                    busyIds={screen.busyIds}
                    canAct={screen.canAct}
                    disabledHint={screen.noActHint}
                    onCancel={invoice => screen.request('cancel', invoice)}
                    onRestore={invoice => screen.request('restore', invoice)}
                    onRemove={invoice => screen.request('remove', invoice)}
                    onPayLink={screen.payLink.open}
                />
            ))}
            {screen.payLink.invoice ? (
                <InvoicePayLinkDialog
                    key={screen.payLink.invoice.id}
                    invoice={screen.payLink.invoice}
                    initialEmail={screen.payLink.initialEmail}
                    state={screen.payLink.state}
                    onSubmit={screen.payLink.submit}
                    onClose={screen.payLink.close}
                />
            ) : null}
            <InvoiceConfirmDialog
                confirm={screen.confirm.value}
                onConfirm={screen.confirm.onConfirm}
                onCancel={screen.confirm.onCancel}
            />
        </div>
    );
};
