'use client';

import { InvoiceIssueCancelOld } from './InvoiceIssueCancelOld';
import { InvoiceIssueOptions } from './InvoiceIssueOptions';
import { InvoiceIssueSetPicker } from './InvoiceIssueSetPicker';
import { InvoiceIssueSubmit } from './InvoiceIssueSubmit';

/** Блок под «Итогом»: наборы, параметры файла, аннулирование прежнего счёта и кнопки. */
export const InvoiceIssuePanel = () => (
    <div className="flex flex-col gap-4">
        <InvoiceIssueSetPicker />
        <InvoiceIssueOptions />
        <InvoiceIssueCancelOld />
        <InvoiceIssueSubmit />
    </div>
);
