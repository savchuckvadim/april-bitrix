import { TableHead, TableHeader, TableRow } from '@workspace/ui/components/table';
import { CALLS_LIST_TEXT } from '@/modules/entities/calls-list';

const T = CALLS_LIST_TEXT.table;

interface CallsListHeadProps {
    /** Оценки скрыты видом разбора портала — без колонки «Оценка AI». */
    hideScores?: boolean;
}

/** Шапка таблицы разборов — одна на таблицу и её скелет. */
export const CallsListHead = ({ hideScores = false }: CallsListHeadProps) => (
    <TableHeader>
        <TableRow>
            <TableHead>{T.startedAt}</TableHead>
            <TableHead>{T.manager}</TableHead>
            <TableHead>{T.client}</TableHead>
            <TableHead>{T.type}</TableHead>
            <TableHead>{T.duration}</TableHead>
            {!hideScores && <TableHead>{T.aiScore}</TableHead>}
            <TableHead>{T.reviews}</TableHead>
            <TableHead className="text-right">
                <span className="sr-only">{T.open}</span>
            </TableHead>
        </TableRow>
    </TableHeader>
);
