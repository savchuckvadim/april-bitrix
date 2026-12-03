'use client';

import { useMemo, type ReactNode } from 'react';
import type { CallPageDto } from '@/modules/entities/call-page';
import { resolveCallView } from '@/modules/entities/call-view';
import { scoreStripCells } from '../lib/call-page-cards';
import { goalLayoutOf } from '../lib/call-goal-layout';
import { shapeCallPage } from '../lib/call-page-shape';
import { useCallPageSelection } from '../model/use-call-page-selection';
import { CallFactsCard } from './CallFactsCard';
import { CallMethodologyCard } from './CallMethodologyCard';
import { CallObjectionsCard } from './CallObjectionsCard';
import { CallPageHeader } from './CallPageHeader';
import { CallScoreStrip } from './CallScoreStrip';
import { CallSectionsCard } from './CallSectionsCard';
import { CallSummaryCard } from './CallSummaryCard';
import { CallTranscriptCard } from './CallTranscriptCard';
import { CallGoalColumn } from './goal/CallGoalColumn';

interface CallPageViewProps {
    data: CallPageDto;
    /** Адрес записи на нашем сайте (прокси), не адрес бэкенда. */
    audioSrc: string;
    /** Над шапкой: «← К списку разборов». */
    topBar?: ReactNode;
    /** Тонкая строка под шапкой (подсказка публичной страницы). */
    belowHeader?: ReactNode;
    /** Вверху левой колонки: блок «Оценка руководителя» или строка о ключе. */
    leftTop?: ReactNode;
}

/**
 * Страница разбора звонка: шапка, сводка оценок, слева разбор (суть, итоги,
 * разделы, возражения, методика), справа — запись и расшифровка с
 * подсветкой мест разбора. На узком экране колонки идут друг за другом.
 * Слоты — для личной страницы руководителя и подсказки публичной.
 *
 * Вид разбора портала (`data.view`) скрывает оценки, общий разбор,
 * рекомендации и числа сводки методики: скрытое не рисуется, опустевшие
 * карточки тоже. Раскладка «от цели» (`mode: goal`) рисует левую колонку
 * по-своему — цель, бейджи, пункты по группам (CallGoalColumn), — когда в
 * ответе есть блок цели или группы пунктов; иначе страница как полная.
 */
export const CallPageView = ({
    data,
    audioSrc,
    topBar,
    belowHeader,
    leftTop,
}: CallPageViewProps) => {
    const view = useMemo(() => resolveCallView(data.view), [data.view]);
    const page = useMemo(() => shapeCallPage(data, view), [data, view]);
    const goalLayout = useMemo(
        () => goalLayoutOf(view, page.methodology),
        [view, page.methodology],
    );
    const state = useCallPageSelection(page);

    return (
        <div
            className="mx-auto max-w-[96rem] space-y-4 px-4 py-6"
            data-call-view-mode={view.mode}
        >
            {topBar}
            <CallPageHeader call={page.call} score={page.score} showScore={!view.hideScores} />
            {belowHeader}
            <CallScoreStrip cells={scoreStripCells(page, view)} />
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,36rem)] 2xl:grid-cols-[minmax(0,1fr)_minmax(0,42rem)]">
                <div className="space-y-4">
                    {leftTop}
                    {goalLayout ? (
                        <CallGoalColumn
                            layout={goalLayout}
                            page={page}
                            hideScores={view.hideScores}
                            onOpenHighlight={state.openHighlightById}
                        />
                    ) : (
                        <>
                            <CallSummaryCard data={page} hideScores={view.hideScores} />
                            <CallFactsCard
                                facts={page.facts}
                                onOpenHighlight={state.openHighlightById}
                            />
                            <CallObjectionsCard
                                objections={page.objections}
                                onOpenHighlight={state.openHighlightById}
                            />
                            <CallSectionsCard
                                sections={page.sections}
                                onOpenHighlight={state.openHighlightById}
                            />
                            <CallMethodologyCard
                                methodology={page.methodology}
                                onOpenHighlight={state.openHighlightById}
                            />
                        </>
                    )}
                </div>
                <aside className="lg:sticky lg:top-4 lg:self-start">
                    <CallTranscriptCard
                        data={page}
                        audioSrc={audioSrc}
                        state={state}
                    />
                </aside>
            </div>
        </div>
    );
};
