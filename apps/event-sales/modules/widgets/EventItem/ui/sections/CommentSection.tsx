'use client';

import { FC } from 'react';
import { ALabel } from '@workspace/april-ui';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Textarea } from '@workspace/ui/components/textarea';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    EV_REPORT_PROP,
    setAndSaveComment,
} from '@/modules/entities/EventReport';
import { cn } from '@workspace/ui/lib/utils';
import {
    COMMENT_MAX_LENGTH,
    LIMIT_COUNTER_THRESHOLD,
} from '@/modules/processes/event/lib/text-limits';
import { FogText } from '@/modules/widgets/EventList/ui/FogText';
import { COMMENT_ROWS, type ReportDensity } from '../../lib/report-density';
import { PresentationDoneControl } from '../report/PresentationDoneControl';
import { CommentBadges } from '@/modules/features/CommentBadges';
import {
    PRESENTATION_REPORT_TEXT,
    PresentationReport,
    selectIsCheckPresentationApplicable,
} from '@/modules/features/AfterPresentation';

/**
 * Комментарий отчёта — главный рабочий инструмент менеджера.
 *
 * Большое поле сразу, без раскрытия: не «строчка, которую надо тянуть»,
 * а полноценное окно. Растёт по содержимому, дальше тянется вручную.
 * Черновик пишется в localStorage, при отправке обязателен.
 *
 * Стартовая высота зависит от того, сколько карточек стоит рядом: одна —
 * комментарию достаётся вся вертикаль, пять — он ужимается, но не ниже
 * читаемого минимума (см. report-density).
 *
 * В углу шапки — отметка презентации: раньше она жила в шапке экрана, далеко
 * от места, где менеджер описывает разговор. Отмечают её ровно тогда, когда
 * пишут комментарий, — теперь она рядом, вместе с объяснением состояния.
 *
 * Отмечено «презентация проведена» (и отчёт о презентации включён на
 * портале) — на месте комментария встаёт отчёт о презентации, а поле
 * комментария остаётся под ним необязательным (решение владельца 01.12) —
 * с 10.12.2026 свёрнутым под «Ещё» отчёта вместе с его необязательными
 * пунктами (раскрыт, если в нём уже есть текст).
 */
interface CommentSectionProps {
    density?: ReportDensity;
    /**
     * Занять всю высоту колонки — на широком экране карточка дотягивается до
     * кнопок отправки справа, вместо того чтобы висеть с пустотой под собой.
     */
    fill?: boolean;
    /** Показывать отметку презентации в углу карточки (visibility.presentation). */
    withPresentation?: boolean;
}

/** Стартовая высота комментария под «Ещё» отчёта о презентации (строк). */
const COMMENT_ROWS_UNDER_REPORT = 2;

/** id поля комментария — для подписи над ним под отчётом о презентации. */
const COMMENT_FIELD_ID = 'event-report-comment';

export const CommentSection: FC<CommentSectionProps> = ({
    density = 'normal',
    withPresentation = false,
    fill = false,
}) => {
    const dispatch = useAppDispatch();
    const comment = useAppSelector(
        s => s.eventReport.report[EV_REPORT_PROP.COMMENT],
    );
    const error = useAppSelector(s => s.event.errors.current.comment);
    // «Что писали при планировании» — комментарий текущей задачи
    // (UF_TASK_EVENT_COMMENT): раньше был виден только в карточке списка.
    const planningComment = useAppSelector(
        s => s.eventTask.current?.eventComment ?? null,
    );
    // Отчёт о презентации стоит на месте комментария и даёт текст сам —
    // менеджеру это надо сказать, иначе он пишет прозу, которую дублирует
    // отчёт.
    const withReport = useAppSelector(selectIsCheckPresentationApplicable);

    const remaining = COMMENT_MAX_LENGTH - comment.length;
    const showCounter =
        comment.length >= COMMENT_MAX_LENGTH * LIMIT_COUNTER_THRESHOLD;

    const commentField = (
        <>
            {withReport && (
                <ALabel
                    htmlId={COMMENT_FIELD_ID}
                    label={PRESENTATION_REPORT_TEXT.commentLabel}
                />
            )}
            <Textarea
                id={COMMENT_FIELD_ID}
                value={comment}
                placeholder={
                    withReport
                        ? PRESENTATION_REPORT_TEXT.commentPlaceholder
                        : 'Как прошёл разговор?'
                }
                aria-invalid={!!error}
                maxLength={COMMENT_MAX_LENGTH}
                onChange={e => dispatch(setAndSaveComment(e.target.value))}
                rows={
                    withReport
                        ? COMMENT_ROWS_UNDER_REPORT
                        : COMMENT_ROWS[density]
                }
                className={cn(
                    'resize-y',
                    // В fill-режиме высоту задаёт карточка, а рост по
                    // содержимому с этим дрался бы.
                    fill && !withReport
                        ? 'min-h-40 flex-1'
                        : 'field-sizing-content',
                )}
            />
            {/* Готовые ответы под полем: набор по итогу работы, нажатие
                    ставит текст в поле. Начал печатать сам — ряд сворачивается. */}
            <CommentBadges />
            {showCounter && (
                <p
                    className={cn(
                        'text-right text-[0.6875rem]',
                        remaining <= 0
                            ? 'font-medium text-destructive'
                            : 'text-muted-foreground',
                    )}
                >
                    осталось {Math.max(remaining, 0)} символов
                </p>
            )}
        </>
    );

    return (
        <SectionCard
            title={
                withReport ? PRESENTATION_REPORT_TEXT.cardTitle : 'Комментарий'
            }
            state={error ? 'error' : 'default'}
            message={error}
            density="comfortable"
            collapsible
            defaultOpen
            actions={withPresentation ? <PresentationDoneControl /> : undefined}
            className={cn(fill && 'flex min-h-0 flex-1 flex-col')}
            contentClassName={cn(fill && 'flex min-h-0 flex-1 flex-col')}
        >
            {withReport ? (
                <PresentationReport
                    more={{
                        content: commentField,
                        count: 1,
                        filled: comment.trim() ? 1 : 0,
                    }}
                />
            ) : (
                commentField
            )}
            {planningComment && (
                <div className="space-y-0.5 border-l-2 border-border pl-2">
                    <p className="text-[0.6875rem] font-medium text-muted-foreground">
                        При планировании писали:
                    </p>
                    <FogText
                        text={planningComment}
                        className="text-xs text-muted-foreground"
                    />
                </div>
            )}
        </SectionCard>
    );
};
