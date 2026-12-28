'use client';

import { Button } from '@workspace/ui/components/button';
import { Checkbox } from '@workspace/ui/components/checkbox';
import { Input } from '@workspace/ui/components/input';
import { useInvoiceIssueContext } from '../model/invoice-issue-context';

/** Формат файла, печати, срок оплаты и номер счёта. */
export const InvoiceIssueOptions = () => {
    const { options } = useInvoiceIssueContext();
    const isPdf = options.format === 'pdf';

    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">Формат</span>
                <div className="flex gap-2" role="group" aria-label="Формат счёта">
                    <Button
                        size="sm"
                        variant={isPdf ? 'default' : 'outline'}
                        aria-pressed={isPdf}
                        onClick={() => options.setFormat('pdf')}
                    >
                        PDF
                    </Button>
                    <Button
                        size="sm"
                        variant={isPdf ? 'outline' : 'default'}
                        aria-pressed={!isPdf}
                        onClick={() => options.setFormat('word')}
                    >
                        Word
                    </Button>
                </div>
            </div>
            {isPdf ? (
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <Checkbox
                        checked={options.withStamps}
                        onCheckedChange={next => options.setWithStamps(next === true)}
                    />
                    С печатями
                </label>
            ) : null}
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                Оплатить счёт до
                <Input
                    type="date"
                    value={options.invoiceDate}
                    onChange={event => options.setInvoiceDate(event.target.value)}
                />
            </label>
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                Номер счёта
                <Input
                    value={options.invoiceNumber}
                    placeholder="Номер присвоит нумератор"
                    onChange={event => options.setInvoiceNumber(event.target.value)}
                />
                {options.numberHint ? <span>{options.numberHint}</span> : null}
            </label>
        </div>
    );
};
