'use client';

import {
    InvoiceIssueFreeLt,
    InvoiceIssueHeader,
    InvoiceIssuePanel,
    InvoiceIssueResult,
    useInvoiceIssueContext,
} from '@/modules/features/invoice-issue/form';
import { PriceTableWidget } from '@/modules/widgets/price-table';

/**
 * Форма «Выставить счёт» на таблице цен: те же мастер строки, количество, скидка,
 * кнопки пакета LT и академии, что на шаге «Цены»; наборы и параметры файла под
 * «Итогом». Поставщик выбирается в шапке приложения, регион — на первом шаге (в
 * счёте без сборки — в заголовке формы).
 */
export const InvoiceIssueScreen = () => {
    const issue = useInvoiceIssueContext();

    // после выдачи таблица цен не показывается: правки не должны уйти в вариант
    if (issue.result) return <InvoiceIssueResult />;

    return (
        <PriceTableWidget
            isPreparing={!issue.isReady}
            notice={<InvoiceIssueHeader />}
            afterGeneral={<InvoiceIssueFreeLt />}
            summary={{ showBack: false, showNext: false, actions: <InvoiceIssuePanel /> }}
        />
    );
};
