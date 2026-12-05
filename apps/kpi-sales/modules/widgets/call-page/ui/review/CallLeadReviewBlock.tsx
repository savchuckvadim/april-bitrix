'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import {
    CALL_REVIEW_LIMITS,
    CALL_REVIEW_TEXT,
    callReviewWording,
    formatCallReviewMoment,
} from '@/modules/entities/call-review';
import type { CallLeadReviewState } from '../../model/use-call-lead-review';
import { CallLeadNotice } from './CallLeadNotice';
import { CallReviewAgreeField } from './CallReviewAgreeField';
import { CallReviewColleagues } from './CallReviewColleagues';
import { CallReviewCommentField } from './CallReviewCommentField';
import { CallReviewItemsList } from './CallReviewItemsList';
import { CallReviewSaveBar } from './CallReviewSaveBar';
import { CallReviewScorePicker } from './CallReviewScorePicker';

const T = CALL_REVIEW_TEXT;

interface CallLeadReviewBlockProps {
    review: CallLeadReviewState;
    /** Оценка AI звонка 1–10 — в вопросе «Согласны ли»; null — без числа. */
    aiScore: number | null;
    /** Оценки скрыты видом разбора портала — без своей оценки 1–10. */
    hideScores: boolean;
}

/**
 * «Оценка руководителя» вверху левой колонки: согласен ли с оценкой AI,
 * своя оценка 1–10, большой комментарий, отмеченные «не так» пункты,
 * «Сохранить»; ниже — отзывы коллег. Без права на отзыв — только строка
 * «Оставить отзыв может руководитель этого сотрудника». Оценки скрыты видом
 * разбора — своей оценки нет (прежнюю сервер сохраняет сам), у коллег оценки
 * не приходят, а подсказки говорят о разборе AI, не об оценке.
 */
export const CallLeadReviewBlock = ({
    review,
    aiScore,
    hideScores,
}: CallLeadReviewBlockProps) => {
    const { view, draft, edit, save, submit, changed } = review;
    if (!view.viewer.canReview) return <CallLeadNotice text={T.noRight} />;
    const wording = callReviewWording(hideScores);

    const expires = formatCallReviewMoment(view.viewer.expiresAt);
    return (
        <SectionCard
            title={T.block.title}
            description={T.block.description}
            accent
            tone="primary"
            collapsible
            footer={
                expires ? (
                    <span className="text-xs text-muted-foreground">{T.expiresAt(expires)}</span>
                ) : undefined
            }
        >
            <div className="space-y-4">
                <CallReviewAgreeField
                    aiScore={aiScore}
                    value={draft.agree}
                    onChange={agree => edit({ type: 'agree', agree })}
                />
                {!hideScores && (
                    <CallReviewScorePicker
                        value={draft.leaderScore}
                        onChange={score => edit({ type: 'score', score })}
                    />
                )}
                <CallReviewCommentField
                    value={draft.comment}
                    placeholder={wording.commentPlaceholder}
                    onChange={comment => edit({ type: 'comment', comment })}
                />
                <div className="space-y-2">
                    <h3 className="text-sm font-medium">
                        {T.items.title}
                        {draft.items.length > 0 &&
                            ` · ${draft.items.length} из ${CALL_REVIEW_LIMITS.items}`}
                    </h3>
                    <CallReviewItemsList
                        items={draft.items}
                        emptyText={T.items.empty}
                        onRemove={item => edit({ type: 'unmark', target: item })}
                    />
                </div>
                <CallReviewSaveBar
                    save={save}
                    savedAt={view.mine?.createdAt ?? null}
                    unchanged={view.mine !== null && !changed}
                    onSave={() => void submit()}
                />
                <CallReviewColleagues reviews={view.colleagues} wording={wording} />
            </div>
        </SectionCard>
    );
};
