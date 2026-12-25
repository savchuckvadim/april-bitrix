'use client';

import { InvoiceIssuePage } from '@/modules/pages/invoice-issue/InvoiceIssuePage';
import { useInvoiceIssueFlow } from '../hooks/use-invoice-issue-flow';
import { FlowLayout } from './FlowLayout';

/**
 * Форма «Выставить счёт» полного потока (/invoices/new): со сборкой над ней тот
 * же степпер, что у шагов, счёт — продолжение шага «Документ» (как
 * /document/offer). Пройденные шаги кликаются, «Цены» и «Комплект» доступны;
 * пока счёт выставляется, шаги закрыты (форма занимает рамку). Объявления
 * «Сделка не сохранена» здесь нет (invoiceIssueFrameProps). Быстрый счёт в
 * пустой сделке — без шагов.
 */
export const InvoiceIssueFlow = () => {
    const flow = useInvoiceIssueFlow();

    return (
        <FlowLayout
            compact={flow.compact}
            showNav={flow.showNav}
            notice={flow.notice}
            lockedSteps={flow.lockedSteps}
            onStep={flow.onStep}
        >
            <InvoiceIssuePage />
        </FlowLayout>
    );
};
