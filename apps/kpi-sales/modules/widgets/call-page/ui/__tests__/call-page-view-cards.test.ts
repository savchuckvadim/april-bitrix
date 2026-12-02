import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { CallPageDto } from '@/modules/entities/call-page';
import { scoreStripCells } from '../../lib/call-page-cards';
import {
    callPage,
    callView,
    checkpoint,
    methodology,
    rawCheckpoint,
    section,
} from '../../lib/__tests__/call-page-view.fixtures';
import { CallCheckpointRow } from '../CallCheckpointRow';
import { CallMethodologyCard } from '../CallMethodologyCard';
import { CallPageHeader } from '../CallPageHeader';
import { CallPageView } from '../CallPageView';
import { CallScoreStrip } from '../CallScoreStrip';
import { CallSectionRow } from '../CallSectionRow';
import { CallSectionsCard } from '../CallSectionsCard';
import { CallSummaryCard } from '../CallSummaryCard';

// Переключатель темы к виду разбора отношения не имеет — заглушка.
vi.mock('@workspace/theme', () => ({ ThemeTogglePanel: () => null }));

/*
 * Вид разбора портала на странице звонка: скрытое не рисуется, пустые
 * карточки тоже, а пустая оценка никогда не печатается как «null» или
 * «null из 10». Без вида страница — как раньше.
 */

const noop = () => undefined;
const render = (element: ReturnType<typeof createElement>): string =>
    renderToStaticMarkup(element);
const noNull = (markup: string) => {
    expect(markup).not.toContain('null');
    expect(markup).not.toContain('NaN');
    expect(markup).not.toContain('undefined');
};

describe('CallPageHeader — оценка звонка в шапке', () => {
    const header = (showScore: boolean, score = callPage().score) =>
        render(createElement(CallPageHeader, { call: callPage().call, score, showScore }));

    it('оценки видны — «Оценка звонка от 1 до 10» и число', () => {
        const markup = header(true);
        expect(markup).toContain('Оценка звонка');
        expect(markup).toContain('от 1 до 10');
        expect(markup).toContain('>6<');
    });

    it('оценки скрыты — ни подписи, ни числа', () => {
        const markup = header(false, { ...callPage().score, score: null });
        expect(markup).not.toContain('Оценка звонка');
        expect(markup).not.toContain('от 1 до 10');
        expect(markup).not.toContain('—');
        noNull(markup);
    });

    it('пометки о срочности нет — бейджа нет', () => {
        const markup = header(true, { ...callPage().score, coachingTitle: null });
        expect(markup).not.toContain('Срочно на разбор');
    });
});

describe('CallScoreStrip — сводка оценок разделов', () => {
    it('оценки видны — ячейки разделов', () => {
        const markup = render(
            createElement(CallScoreStrip, { cells: scoreStripCells(callPage(), callView()) }),
        );
        expect(markup).toContain('Оценки разделов');
        expect(markup).toContain('Презентация');
    });

    it('оценки скрыты — сводки нет совсем', () => {
        const cells = scoreStripCells(callPage(), callView({ hideScores: true }));
        expect(render(createElement(CallScoreStrip, { cells }))).toBe('');
    });
});

describe('CallSummaryCard — «Суть и оценка»', () => {
    it('всё видно — заголовок с оценкой, «почему такая оценка», числа', () => {
        const markup = render(
            createElement(CallSummaryCard, { data: callPage(), hideScores: false }),
        );
        expect(markup).toContain('Суть и оценка');
        expect(markup).toContain('Почему такая оценка');
        expect(markup).toContain('Взвешенная оценка — 58 из 100');
        expect(markup).toContain('Что сделать по этому звонку');
    });

    it('оценки скрыты — «Суть разговора» без блока про оценку', () => {
        const page = callPage({
            score: {
                ...callPage().score,
                score: null,
                weightedScore: null,
                scriptCompliance: null,
                explanation: null,
            },
        });
        const markup = render(createElement(CallSummaryCard, { data: page, hideScores: true }));
        expect(markup).toContain('Суть разговора');
        expect(markup).not.toContain('Суть и оценка');
        expect(markup).not.toContain('Почему такая оценка');
        expect(markup).not.toContain('из 100');
        noNull(markup);
    });

    it('без сути, оценок и рекомендаций — карточки нет', () => {
        const page = callPage({
            summary: null,
            recommendations: [],
            employeeRecommendations: null,
            score: {
                score: null,
                weightedScore: null,
                scriptCompliance: null,
                explanation: null,
                coachingTitle: null,
                incompleteNote: null,
            },
        });
        expect(render(createElement(CallSummaryCard, { data: page, hideScores: true }))).toBe('');
    });
});

describe('CallSectionsCard / CallSectionRow — разделы', () => {
    const row = (score: number | null) =>
        render(
            createElement(CallSectionRow, {
                section: section({ score }),
                anchorId: 'call-section-0',
                onOpenHighlight: noop,
            }),
        );

    it('оценка есть — «6 из 10»', () => {
        expect(row(6)).toContain('6 из 10');
    });

    it('оценки нет — бейджа нет, «null из 10» не бывает', () => {
        const markup = row(null);
        expect(markup).not.toContain('из 10');
        noNull(markup);
    });

    it('разделов нет — карточки нет', () => {
        expect(
            render(createElement(CallSectionsCard, { sections: [], onOpenHighlight: noop })),
        ).toBe('');
    });
});

describe('CallMethodologyCard — проверка по методике', () => {
    const card = (value: ReturnType<typeof methodology> | null) =>
        render(createElement(CallMethodologyCard, { methodology: value, onOpenHighlight: noop }));

    it('числа есть — «Выполнено пунктов: 7 из 11» и связки', () => {
        const markup = card(methodology());
        expect(markup).toContain('Выполнено пунктов: 7 из 11');
        expect(markup).toContain('Полных связок');
    });

    it('число выключено — статусы пунктов без строки «Выполнено пунктов»', () => {
        const markup = card(
            methodology({ checkpointsDone: null, checkpointsTotal: null, spiralsNote: null }),
        );
        expect(markup).toContain('Методика Полянского');
        expect(markup).toContain('Выявил потребность');
        expect(markup).toContain('Выполнен');
        expect(markup).not.toContain('Выполнено пунктов');
        noNull(markup);
    });

    it('без пунктов и чисел — карточки нет', () => {
        expect(
            card(
                methodology({
                    checkpointsDone: null,
                    checkpointsTotal: null,
                    spiralsNote: null,
                    checkpoints: [],
                }),
            ),
        ).toBe('');
    });

    it('методики нет — карточки нет', () => {
        expect(card(null)).toBe('');
    });
});

describe('CallCheckpointRow — пункт методики', () => {
    const row = (value: ReturnType<typeof checkpoint>) =>
        render(createElement(CallCheckpointRow, { checkpoint: value, onOpenHighlight: noop }));

    it('без окраски с сервера — цвет по статусу, как раньше', () => {
        expect(row(checkpoint({ status: 'done' }))).toContain('bg-success/10');
        expect(row(checkpoint({ status: 'missed', statusTitle: 'Пропущен' }))).toContain(
            'bg-destructive/10',
        );
    });

    it('окраска с сервера главнее статуса', () => {
        const markup = row(checkpoint({ status: 'done', tone: 'bad' }));
        expect(markup).toContain('bg-destructive/10');
        expect(markup).not.toContain('bg-success/10');
    });

    it('лишние поля нового сервера не мешают: подпись и окраска — с сервера', () => {
        const markup = row(
            rawCheckpoint({
                status: 'missed',
                statusTitle: 'Не проверено из-за сбоя',
                tone: 'neutral',
                kind: 'check',
                unchecked: true,
                disputed: true,
            }),
        );
        expect(markup).toContain('Не проверено из-за сбоя');
        expect(markup).not.toContain('bg-destructive/10');
        noNull(markup);
    });

    it('«не относится» + нейтрально с сервера — та же приглушённая разметка, что без окраски', () => {
        const plain = row(checkpoint({ status: 'not_applicable', statusTitle: 'Не относится' }));
        const neutral = row(
            checkpoint({ status: 'not_applicable', statusTitle: 'Не относится', tone: 'neutral' }),
        );
        expect(neutral).toBe(plain);
        expect(plain).toContain('bg-muted');
    });
});

describe('CallPageView — страница целиком', () => {
    const page = (patch: Partial<CallPageDto> = {}) =>
        render(createElement(CallPageView, { data: callPage(patch), audioSrc: '/audio' }));

    it('без вида разбора (старый сервер) — всё как раньше', () => {
        const markup = page();
        expect(markup).toContain('data-call-view-mode="full"');
        expect(markup).toContain('Оценка звонка');
        expect(markup).toContain('Оценки разделов');
        expect(markup).toContain('Суть и оценка');
        expect(markup).toContain('Разделы разговора');
        expect(markup).toContain('6 из 10');
        expect(markup).toContain('Как стоило');
        expect(markup).toContain('Что сделать по этому звонку');
        expect(markup).toContain('Срочно на разбор');
        expect(markup).toContain('Выполнено пунктов: 7 из 11');
    });

    it('скрыто всё, что можно скрыть — ни оценок, ни разделов, ни советов, ни чисел', () => {
        // Сервер присылает уже очищенную карточку; здесь — «сырая», чтобы
        // проверить, что и пропущенное сервером не покажется.
        const markup = page({
            view: callView({
                mode: 'goal',
                hideScores: true,
                hideBase: true,
                hideChecklists: true,
                recommendations: 'none',
                summaryNumber: false,
                recommendationsShown: false,
            }),
        });
        expect(markup).toContain('data-call-view-mode="goal"');
        expect(markup).not.toContain('Оценка звонка');
        expect(markup).not.toContain('Оценки разделов');
        expect(markup).not.toContain('Суть и оценка');
        expect(markup).toContain('Суть разговора');
        expect(markup).not.toContain('Почему такая оценка');
        expect(markup).not.toContain('Разделы разговора');
        expect(markup).not.toContain('из 10');
        expect(markup).not.toContain('Что сделать по этому звонку');
        expect(markup).not.toContain('Что потренировать менеджеру');
        expect(markup).not.toContain('Срочно на разбор');
        expect(markup).not.toContain('Выполнено пунктов');
        expect(markup).not.toContain('Полных связок');
        expect(markup).toContain('Выявил потребность');
        noNull(markup);
    });

    it('рекомендации не отданы — без советов, разделы с оценкой остаются', () => {
        const markup = page({ view: callView({ recommendationsShown: false }) });
        expect(markup).toContain('Разделы разговора');
        expect(markup).toContain('6 из 10');
        expect(markup).not.toContain('Как стоило');
        expect(markup).not.toContain('Что сделать по этому звонку');
    });

    it('битый вид разбора — как раньше', () => {
        const markup = page({ view: 'hide-everything' });
        expect(markup).toContain('Оценка звонка');
        expect(markup).toContain('Разделы разговора');
    });
});
