import { TableCell } from '@workspace/ui/components/table';
import { CALLS_LIST_TEXT } from '@/modules/entities/calls-list';
import { CallsListCellLink } from './CallsListCellLink';
import { CallsListOpenCell } from './CallsListOpenCell';

const T = CALLS_LIST_TEXT.conversation;

/**
 * Конец строки ранней записи разговора: вместо оценки AI и отзывов —
 * «Часть разговора», вместо «Открыть» — «Разбор всего разговора» (ссылка
 * ведёт на страницу главной записи). Оценки, бейджей и отзывов у такой
 * записи нет.
 */
export const CallsListEarlyCells = ({ href }: { href: string | null }) => (
    <>
        <TableCell colSpan={2}>
            <CallsListCellLink href={href}>
                <span className="text-xs text-muted-foreground">{T.early}</span>
            </CallsListCellLink>
        </TableCell>
        <CallsListOpenCell href={href} label={T.earlyLink} />
    </>
);
