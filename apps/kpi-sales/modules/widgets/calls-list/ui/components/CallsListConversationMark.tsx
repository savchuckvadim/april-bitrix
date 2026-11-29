import { ToneBadge } from '@workspace/april-ui/badges';
import { CALLS_LIST_TEXT } from '@/modules/entities/calls-list';

const T = CALLS_LIST_TEXT.conversation;

/**
 * Пометка у длительности главной записи: «разговор из 3 записей».
 * Подсказка объясняет, почему длительность — всего разговора.
 */
export const CallsListConversationMark = ({ recordsCount }: { recordsCount: number }) => (
    <div className="mt-1">
        <ToneBadge tone="muted" variant="soft" size="sm" title={T.markHint}>
            {T.mark(recordsCount)}
        </ToneBadge>
    </div>
);
