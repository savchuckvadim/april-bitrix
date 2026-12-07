import { ToneBadge } from '@workspace/april-ui/badges';
import { ThemeTogglePanel } from '@workspace/theme';
import {
    conversationOf,
    formatScore,
    scoreTone,
    type CallPageCallDto,
    type CallPageScoreDto,
} from '@/modules/entities/call-page';
import { callPageHeaderView } from '../lib/call-page-header';
import { CALL_PAGE_HEADER_TEXT as T } from '../lib/call-page-header.texts';
import { callTypeReviewTarget } from '../lib/call-review-targets';
import { CallConversationNote } from './CallConversationNote';
import { CallPageCrmLinks } from './CallPageCrmLinks';
import { CallReviewMarkButton } from './review/CallReviewMarkButton';

interface CallPageHeaderProps {
    call: CallPageCallDto;
    score: CallPageScoreDto;
    /** Оценка звонка справа; false — оценки скрыты видом разбора портала. */
    showScore: boolean;
}

/**
 * Шапка страницы: кто, какой звонок, номер разбора и клиент (по ним звонок
 * находится в списке и в CRM), когда, приоритет разбора, сделка в Битрикс24
 * заметной кнопкой и крупно — оценка звонка (видна с первого взгляда,
 * решение владельца 17.11.2026). Оценки разделов — в сводке под шапкой.
 * Справа — переключатель темы, как на остальных страницах (18.11.2026). В
 * режиме руководителя у типа звонка — «Не так». Разговор из нескольких
 * записей — ещё пояснение под датой (длительность — всего разговора, дата —
 * начало первой записи: так их отдаёт бэкенд). Оценки скрыты видом разбора —
 * справа только переключатель темы. Номера и клиента бэк пока не присылает —
 * их нет, пока не придут.
 */
export const CallPageHeader = ({ call, score, showScore }: CallPageHeaderProps) => {
    const conversation = conversationOf(call);
    const header = callPageHeaderView(call);
    const identity = [header.number, header.client].filter(
        (item): item is string => item !== null,
    );

    return (
        <header className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-semibold">{header.title}</h1>
                    {call.callTypeTitle && (
                        <ToneBadge tone="primary" variant="soft">
                            {call.callTypeTitle}
                        </ToneBadge>
                    )}
                    <CallReviewMarkButton target={callTypeReviewTarget(call)} />
                    {score.coachingTitle && (
                        <ToneBadge tone="warning" variant="soft">
                            {score.coachingTitle}
                        </ToneBadge>
                    )}
                </div>
                {identity.length > 0 && (
                    <p className="break-words font-medium">{identity.join(' · ')}</p>
                )}
                {header.details.length > 0 && (
                    <p className="text-sm text-muted-foreground">
                        {header.details.join(' · ')}
                    </p>
                )}
                {conversation && <CallConversationNote conversation={conversation} />}
                {call.callTypeReason && (
                    <p className="text-sm text-muted-foreground">
                        {call.callTypeReason}
                    </p>
                )}
                <CallPageCrmLinks call={call} />
            </div>

            <div className="flex shrink-0 items-center gap-4">
                <ThemeTogglePanel />
                {showScore && (
                    <>
                        <div className="text-right">
                            <p className="text-xs text-muted-foreground">{T.scoreTitle}</p>
                            <p className="text-xs text-muted-foreground">{T.scoreScale}</p>
                        </div>
                        <ToneBadge
                            tone={scoreTone(score.score)}
                            className="px-3 py-1 text-2xl font-semibold"
                        >
                            {formatScore(score.score)}
                        </ToneBadge>
                    </>
                )}
            </div>
        </header>
    );
};
