import { TableCell, TableRow } from '@workspace/ui/components/table';
import { ToneBadge } from '@workspace/april-ui/badges';
import { cn } from '@workspace/ui/lib/utils';
import { formatDuration, formatScore, scoreTone } from '@/modules/entities/call-page';
import {
    CALLS_LIST_TEXT,
    callsListRowHref,
    callsListRowKind,
    conversationRecordsCount,
    formatCallsListMoment,
    type CallsListItem,
} from '@/modules/entities/calls-list';
import { CallsListCellLink } from './CallsListCellLink';
import { CallsListConversationMark } from './CallsListConversationMark';
import { CallsListEarlyCells } from './CallsListEarlyCells';
import { CallsListOpenCell } from './CallsListOpenCell';
import { CallsListReviewsCell } from './CallsListReviewsCell';
import { CallsListRowBadges } from './CallsListRowBadges';

const T = CALLS_LIST_TEXT.table;

/**
 * Строка списка: дата и время, сотрудник, клиент (под ним бейджи звонка),
 * тип, длительность, оценка AI (цвет как на витрине), отзывы руководителей,
 * «Открыть». Каждая ячейка — ссылка на разбор (личная ссылка руководителя с
 * `?from=calls`). Разговор из нескольких записей: у главной записи под
 * длительностью пометка «разговор из N записей»; ранняя запись приглушена, без
 * оценки, бейджей и отзывов — «Часть разговора» и «Разбор всего разговора».
 * Оценки скрыты видом разбора портала — ячейки оценки нет.
 */
export const CallsListRow = ({
    item,
    hideScores = false,
}: {
    item: CallsListItem;
    hideScores?: boolean;
}) => {
    const href = callsListRowHref(item.url);
    const early = callsListRowKind(item) === 'early';
    const recordsCount = conversationRecordsCount(item);
    return (
        <TableRow className={cn(href && 'cursor-pointer', early && 'opacity-60')}>
            <TableCell className="whitespace-nowrap tabular-nums">
                <CallsListCellLink href={href}>
                    {formatCallsListMoment(item.startedAt)}
                </CallsListCellLink>
            </TableCell>
            <TableCell className="min-w-40">
                <CallsListCellLink href={href}>
                    {item.managerName ?? T.noManager}
                </CallsListCellLink>
            </TableCell>
            <TableCell className="min-w-48 max-w-80">
                <CallsListCellLink href={href}>
                    <span className="line-clamp-2">{item.client ?? T.noValue}</span>
                    {!early && <CallsListRowBadges badges={item.badges} />}
                </CallsListCellLink>
            </TableCell>
            <TableCell>
                <CallsListCellLink href={href}>
                    {item.callTypeTitle ? (
                        // Текст — цветом обычного текста таблицы: бледная
                        // синяя мелкая плашка не читалась (обзор 07.12).
                        <ToneBadge tone="neutral" variant="soft">
                            {item.callTypeTitle}
                        </ToneBadge>
                    ) : (
                        T.noValue
                    )}
                </CallsListCellLink>
            </TableCell>
            <TableCell className="whitespace-nowrap tabular-nums">
                <CallsListCellLink href={href}>
                    {formatDuration(item.durationSec) ?? T.noValue}
                    {recordsCount !== null && (
                        <CallsListConversationMark recordsCount={recordsCount} />
                    )}
                </CallsListCellLink>
            </TableCell>
            {early ? (
                <CallsListEarlyCells href={href} hideScores={hideScores} />
            ) : (
                <>
                    {!hideScores && (
                        <TableCell>
                            <CallsListCellLink href={href}>
                                <ToneBadge tone={scoreTone(item.aiScore)} variant="soft">
                                    {formatScore(item.aiScore)}
                                </ToneBadge>
                            </CallsListCellLink>
                        </TableCell>
                    )}
                    <TableCell className="min-w-40">
                        <CallsListCellLink href={href}>
                            <CallsListReviewsCell
                                reviews={item.reviews}
                                hideScores={hideScores}
                            />
                        </CallsListCellLink>
                    </TableCell>
                    <CallsListOpenCell href={href} />
                </>
            )}
        </TableRow>
    );
};
