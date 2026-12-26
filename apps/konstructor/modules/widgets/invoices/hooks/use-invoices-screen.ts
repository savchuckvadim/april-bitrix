'use client';

import { useCallback, useMemo, useState } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    countVersionsByNumber,
    summarizeInvoices,
    useDealInvoiceActions,
    useDealInvoices,
    type DealInvoice,
    type DealInvoiceAction,
} from '@/modules/entities/deal-invoice';
import { groupInvoices, type InvoicesScope } from '../lib/group-invoices.util';
import { selectHasVariantSmart } from '../lib/has-variant-smart.selector';
import { planInvoiceRequest, type InvoiceConfirm } from '../lib/invoice-confirm.util';
import {
    ALL_PROVIDERS,
    effectiveProviderFilter,
    filterInvoicesByProvider,
    hasManyInvoiceProviders,
    invoiceProviderOptions,
} from '../lib/invoice-provider.util';
import { toInvoiceRowModel, type InvoiceGroupModel } from '../lib/invoice-row-model.util';
import { invoicesEmptyNote } from '../lib/invoices-empty-note.util';
import { resolveInvoiceFreshness } from '@/modules/entities/deal-invoice/lib/is-invoice-current.util';
import { variantGroupTitle } from '../lib/variant-group-title.util';
import { useCurrentSetResolver } from '@/modules/entities/deal-invoice/lib/hooks/use-current-set-resolver';
import { usePayLinkScreen } from './use-pay-link-screen';

/** Почему кнопки действий недоступны: подсказка для менеджера. */
export const NO_USER_HINT = 'Действия недоступны: не определён сотрудник Битрикса, от имени которого они делаются';

/**
 * Вкладка «Счета»: счета сделки одним запросом на вход, группы по вариантам,
 * итог, метки актуальности и действия. Страница ничего не считает: ветвится
 * по готовым флагам и данным отсюда.
 */
export const useInvoicesScreen = () => {
    const domain = useAppSelector(state => state.app.domain);
    const dealId = useAppSelector(state => state.app.dealId);
    const requesterUserId = useAppSelector(state => String(state.app.bitrix.user?.ID ?? ''));
    const openVariantSmartId = useAppSelector(state => state.complectVariant.openVariantSmartId);
    const variantItems = useAppSelector(state => state.complectVariant.items);
    const hasVariantSmart = useAppSelector(selectHasVariantSmart);
    const providers = useAppSelector(state => state.documentProvider.items);

    const [scope, setScope] = useState<InvoicesScope>('all');
    const [providerChoice, setProviderChoice] = useState<string>(ALL_PROVIDERS);
    const [confirm, setConfirm] = useState<InvoiceConfirm | null>(null);

    const hasDeal = dealId !== null && Boolean(domain);
    const list = useDealInvoices(hasDeal ? { domain, dealId } : null);
    const resolveCurrentSet = useCurrentSetResolver(hasVariantSmart);

    const actions = useDealInvoiceActions({
        domain,
        dealId: dealId ?? 0,
        requesterUserId,
        items: list.items,
        onUpdated: list.replace,
        onRemoved: list.drop,
        reload: list.reload,
    });

    const payLink = usePayLinkScreen({ items: list.items, onLinked: list.patchPayLink, reload: list.reload });

    const versionCounts = useMemo(() => countVersionsByNumber(list.items), [list.items]);
    const summary = useMemo(() => summarizeInvoices(list.items), [list.items]);
    // фильтр по поставщику нужен, когда счета сделки выставлены на разных поставщиков
    const providerOptions = useMemo(() => invoiceProviderOptions(list.items), [list.items]);
    const providerFilter = effectiveProviderFilter(providerChoice, providerOptions);

    const groups = useMemo<InvoiceGroupModel[]>(
        () =>
            groupInvoices({
                invoices: filterInvoicesByProvider(list.items, providerFilter),
                openVariantSmartId,
                hasVariantSmart,
                scope,
                titleOf: variantSmartId => variantGroupTitle(variantSmartId, variantItems),
            }).map(({ invoices, ...group }) => ({
                ...group,
                rows: invoices.map(invoice =>
                    toInvoiceRowModel({
                        invoice,
                        versionCounts,
                        freshness: resolveInvoiceFreshness(invoice, resolveCurrentSet),
                        providers,
                    }),
                ),
            })),
        [
            list.items,
            providerFilter,
            openVariantSmartId,
            hasVariantSmart,
            scope,
            variantItems,
            versionCounts,
            resolveCurrentSet,
            providers,
        ],
    );

    const { run } = actions;
    const request = useCallback(
        (action: DealInvoiceAction, invoice: DealInvoice) => {
            const plan = planInvoiceRequest(action, invoice);
            if (plan.type === 'run') void run(plan.action, plan.invoice);
            else setConfirm(plan.confirm);
        },
        [run],
    );

    const confirmed = useCallback(() => {
        if (!confirm) return;
        setConfirm(null);
        void run(confirm.action, confirm.invoice);
    }, [confirm, run]);

    return {
        hasDeal,
        hasVariantSmart,
        status: list.status,
        error: list.error,
        reload: list.reload,
        isEmpty: list.status === 'ready' && list.items.length === 0,
        summary,
        groups,
        // переключатель нужен, пока есть что отсекать: открытый вариант на портале со смартом
        canSwitchScope: hasVariantSmart && openVariantSmartId !== null,
        scope,
        setScope,
        providerFilter: {
            isVisible: hasManyInvoiceProviders(providerOptions),
            value: providerFilter,
            options: providerOptions,
            set: setProviderChoice,
        },
        // фильтры отсекли всё: счета у сделки есть, под условия не попал ни один
        isScopeEmpty: list.items.length > 0 && groups.length === 0,
        emptyNote: invoicesEmptyNote({ scope, isProviderFiltered: providerFilter !== ALL_PROVIDERS }),
        // без id сотрудника сервер действие всё равно отклонит
        canAct: requesterUserId !== '',
        noActHint: requesterUserId === '' ? NO_USER_HINT : null,
        // над счётом, по которому идёт выдача ссылки, действия тоже недоступны
        busyIds: new Set([...actions.busyIds, ...payLink.submittingIds]),
        payLink,
        request,
        confirm: {
            value: confirm,
            onConfirm: confirmed,
            onCancel: () => setConfirm(null),
        },
    };
};

/** Данные и действия вкладки «Счета». */
export type InvoicesScreen = ReturnType<typeof useInvoicesScreen>;
