import { SectionCard } from '@workspace/april-ui/surfaces';
import type { CallPageDto } from '@/modules/entities/call-page';
import { callSummaryView, isCallSummaryEmpty } from '../lib/call-page-cards';
import { CALL_PAGE_CARDS_TEXT } from '../lib/call-page-cards.texts';

const HEADING = 'text-xs font-medium uppercase tracking-wide text-muted-foreground';
const T = CALL_PAGE_CARDS_TEXT.summary;

interface CallSummaryCardProps {
    data: CallPageDto;
    /** Оценки скрыты видом разбора портала — карточка называется «Суть разговора». */
    hideScores: boolean;
}

/**
 * Суть разговора, из чего сложилась оценка и что сделать. Скрытое видом
 * разбора (оценки, рекомендации) не показывается; не осталось ничего —
 * карточки нет.
 */
export const CallSummaryCard = ({ data, hideScores }: CallSummaryCardProps) => {
    const summary = callSummaryView(data, { hideScores });
    if (isCallSummaryEmpty(summary)) return null;

    return (
        <SectionCard title={summary.title}>
            <div className="space-y-4 text-sm">
                {summary.incompleteNote && (
                    <p className="rounded-md bg-warning/15 px-3 py-2">
                        {summary.incompleteNote}
                    </p>
                )}
                {summary.summary && <p>{summary.summary}</p>}
                {(summary.explanation || summary.numbers.length > 0) && (
                    <div className="space-y-1">
                        <h3 className={HEADING}>{T.why}</h3>
                        {summary.explanation && <p>{summary.explanation}</p>}
                        {summary.numbers.length > 0 && (
                            <p className="text-muted-foreground">
                                {summary.numbers.join(' · ')}
                            </p>
                        )}
                    </div>
                )}
                {summary.recommendations.length > 0 && (
                    <div className="space-y-1">
                        <h3 className={HEADING}>{T.todo}</h3>
                        <ul className="list-disc space-y-1 pl-5">
                            {summary.recommendations.map(item => (
                                <li key={item}>{item}</li>
                            ))}
                        </ul>
                    </div>
                )}
                {summary.coaching && (
                    <div className="space-y-1">
                        <h3 className={HEADING}>{T.coaching}</h3>
                        <p>{summary.coaching}</p>
                    </div>
                )}
            </div>
        </SectionCard>
    );
};
