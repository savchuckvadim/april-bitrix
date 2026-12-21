'use client';

import {
    InvoiceIssueFreeLt,
    InvoiceIssueHeader,
    InvoiceIssuePanel,
    InvoiceIssueParams,
    InvoiceIssueResult,
    useInvoiceIssueContext,
} from '@/modules/features/invoice-issue/form';
import { PriceTableWidget } from '@/modules/widgets/price-table';

/**
 * Форма «Выставить счёт» на таблице цен: те же мастер строки, количество, скидка,
 * кнопки пакета LT и академии, что на шаге «Цены»; регион и поставщик над
 * наборами, наборы и параметры файла под «Итогом».
 */
export const InvoiceIssueScreen = () => {
    const issue = useInvoiceIssueContext();

    // после выдачи таблица цен не показывается: правки не должны уйти в вариант
    if (issue.result) return <InvoiceIssueResult />;

    return (
        <PriceTableWidget
            isPreparing={!issue.isReady}
            notice={<InvoiceIssueHeader />}
            beforeSets={<InvoiceIssueParams />}
            afterGeneral={<InvoiceIssueFreeLt />}
            summary={{ showBack: false, showNext: false, actions: <InvoiceIssuePanel /> }}
        />
    );
};
