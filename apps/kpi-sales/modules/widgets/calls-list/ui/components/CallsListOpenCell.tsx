import { TableCell } from '@workspace/ui/components/table';
import { CALLS_LIST_TEXT } from '@/modules/entities/calls-list';

const T = CALLS_LIST_TEXT.table;

interface CallsListOpenCellProps {
    /** Ссылка строки на разбор; нет — «нет ссылки» с подсказкой. */
    href: string | null;
    /** Подпись ссылки; по умолчанию «Открыть →». */
    label?: string;
}

/** Последняя ячейка строки: ссылка на разбор (единственная в порядке Tab). */
export const CallsListOpenCell = ({ href, label = T.openLink }: CallsListOpenCellProps) => (
    <TableCell className="whitespace-nowrap text-right">
        {href ? (
            <a href={href} title={T.openTitle} className="text-sm text-primary hover:underline">
                {label}
            </a>
        ) : (
            <span title={T.noLinkTitle} className="text-xs text-muted-foreground">
                {T.noLink}
            </span>
        )}
    </TableCell>
);
