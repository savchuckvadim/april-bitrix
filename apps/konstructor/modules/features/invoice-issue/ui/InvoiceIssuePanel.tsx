'use client';

import { InvoiceIssueOptions } from './InvoiceIssueOptions';
import { InvoiceIssueSetPicker } from './InvoiceIssueSetPicker';
import { InvoiceIssueSubmit } from './InvoiceIssueSubmit';

/** Блок под «Итогом»: наборы, параметры файла и кнопки (аннулирование прежнего счёта — у главной). */
export const InvoiceIssuePanel = () => (
    <div className="flex flex-col gap-4">
        <InvoiceIssueSetPicker />
        <InvoiceIssueOptions />
        <InvoiceIssueSubmit />
    </div>
);
