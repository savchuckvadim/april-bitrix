'use client';

import { Button } from '@workspace/ui/components/button';
import { Screen, ScreenHeader } from '@/modules/shared';
import { useInvoiceIssueHeader } from '../hooks/use-invoice-issue-header';
import { useInvoiceIssueContext } from '../model/invoice-issue-context';

/**
 * Экран после выдачи, когда запись неполная (файл не лёг на Диск или счёта нет в
 * журнале): только чтение. Таблица цен не показывается, поэтому правки после
 * выдачи не уйдут в вариант. Есть причина, ссылки на файлы, «К счетам» и
 * «Выставить ещё».
 */
export const InvoiceIssueResult = () => {
    const { result } = useInvoiceIssueContext();
    const header = useInvoiceIssueHeader();
    if (!result) return null;

    return (
        <Screen width="narrow">
            <ScreenHeader title="Счёт выставлен" />
            <div className="flex flex-col gap-3" role="status">
                <p className="text-sm text-warning">{result.text}</p>
                <ul className="flex flex-col gap-1 text-sm">
                    {result.links.map(link => (
                        <li key={link.key}>
                            <a className="text-primary underline" href={link.url} target="_blank" rel="noreferrer">
                                Счёт № {link.number}
                            </a>
                        </li>
                    ))}
                </ul>
                {result.warnings.length ? (
                    <ul className="flex list-disc flex-col gap-1 pl-4 text-xs text-muted-foreground">
                        {result.warnings.map(warning => (
                            <li key={warning}>{warning}</li>
                        ))}
                    </ul>
                ) : null}
                <div className="flex flex-wrap gap-2">
                    <Button onClick={header.toInvoices}>К счетам</Button>
                    <Button variant="outline" onClick={result.again}>
                        Выставить ещё
                    </Button>
                </div>
            </div>
        </Screen>
    );
};
