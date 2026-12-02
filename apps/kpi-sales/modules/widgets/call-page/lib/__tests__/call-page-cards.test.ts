import { describe, expect, it } from 'vitest';
import {
    callSummaryView,
    checkpointBadge,
    hasMethodologyContent,
    isCallSummaryEmpty,
    methodologySummary,
    scoreStripCells,
    sectionScoreLabel,
} from '../call-page-cards';
import { shapeCallPage } from '../call-page-shape';
import {
    callPage,
    callView,
    checkpoint,
    methodology,
    rawCheckpoint,
} from './call-page-view.fixtures';

/*
 * Числа печатаются только настоящие: пустая оценка никогда не становится
 * «null из 10». Карточка, где после скрытия ничего не осталось, не рисуется.
 */

describe('scoreStripCells — сводка оценок под шапкой', () => {
    it('оценки видны — по ячейке на раздел, оценки звонка там нет', () => {
        const cells = scoreStripCells(callPage(), callView());
        expect(cells.map(cell => [cell.title, cell.score])).toEqual([['Презентация', 6]]);
    });

    it('оценки скрыты — сводки нет', () => {
        expect(scoreStripCells(callPage(), callView({ hideScores: true }))).toEqual([]);
    });

    it('разделов нет — сводки нет', () => {
        expect(scoreStripCells(callPage({ sections: [] }), callView())).toEqual([]);
    });
});

describe('sectionScoreLabel — оценка раздела', () => {
    it('число — «6 из 10», дробное — с запятой', () => {
        expect(sectionScoreLabel(6)).toBe('6 из 10');
        expect(sectionScoreLabel(6.5)).toBe('6,5 из 10');
    });

    it.each([null, undefined, Number.NaN])('%s — бейджа нет', score => {
        expect(sectionScoreLabel(score)).toBeNull();
    });
});

describe('callSummaryView — «Суть и оценка»', () => {
    it('всё видно — заголовок с оценкой, числа, рекомендации', () => {
        const view = callSummaryView(callPage(), callView());
        expect(view.title).toBe('Суть и оценка');
        expect(view.numbers).toEqual([
            'Взвешенная оценка — 58 из 100',
            'Соответствие скрипту — 70 %',
        ]);
        expect(view.recommendations).toHaveLength(1);
        expect(view.coaching).not.toBeNull();
        expect(isCallSummaryEmpty(view)).toBe(false);
    });

    it('оценки скрыты — «Суть разговора», ни чисел, ни пояснения к оценке', () => {
        const options = callView({ hideScores: true });
        const view = callSummaryView(shapeCallPage(callPage(), options), options);
        expect(view.title).toBe('Суть разговора');
        expect(view.numbers).toEqual([]);
        expect(view.explanation).toBeNull();
    });

    it('числа без оценок не печатаются, даже если сервер их прислал', () => {
        const view = callSummaryView(
            callPage({
                score: { ...callPage().score, weightedScore: null, scriptCompliance: Number.NaN },
            }),
            callView(),
        );
        expect(view.numbers).toEqual([]);
    });

    it('после скрытия оценок и рекомендаций без сути — карточки нет', () => {
        const options = callView({ hideScores: true, recommendationsShown: false });
        const page = shapeCallPage(callPage({ summary: null }), options);
        expect(isCallSummaryEmpty(callSummaryView(page, options))).toBe(true);
    });

    it('пометка о неполном разборе одна держит карточку', () => {
        const page = callPage({
            summary: null,
            recommendations: [],
            employeeRecommendations: null,
            score: { ...callPage().score, incompleteNote: 'Разбор ещё дополняется.' },
        });
        const options = callView({ hideScores: true });
        expect(isCallSummaryEmpty(callSummaryView(shapeCallPage(page, options), options))).toBe(
            false,
        );
    });

    it('пустые строки рекомендаций и пробелы не считаются', () => {
        const view = callSummaryView(
            callPage({
                summary: '  ',
                recommendations: ['', '  '],
                employeeRecommendations: ' ',
                score: {
                    score: null,
                    weightedScore: null,
                    scriptCompliance: null,
                    explanation: '',
                    coachingTitle: null,
                    incompleteNote: null,
                },
            }),
            callView(),
        );
        expect(isCallSummaryEmpty(view)).toBe(true);
    });
});

describe('methodologySummary — «Выполнено пунктов»', () => {
    it('числа есть — строка', () => {
        expect(methodologySummary(methodology())).toBe('Выполнено пунктов: 7 из 11');
    });

    it('0 из 0 — тоже строка, как раньше', () => {
        expect(
            methodologySummary(methodology({ checkpointsDone: 0, checkpointsTotal: 0 })),
        ).toBe('Выполнено пунктов: 0 из 0');
    });

    it.each([
        [null, 11],
        [7, null],
        [null, null],
    ])('выполнено %s из %s — строки нет', (done, total) => {
        expect(
            methodologySummary(methodology({ checkpointsDone: done, checkpointsTotal: total })),
        ).toBeNull();
    });
});

describe('hasMethodologyContent — есть ли что показать', () => {
    it('без чисел, но с пунктами — карточка есть', () => {
        expect(
            hasMethodologyContent(
                methodology({ checkpointsDone: null, checkpointsTotal: null, spiralsNote: null }),
            ),
        ).toBe(true);
    });

    it('без чисел и без пунктов — карточки нет', () => {
        expect(
            hasMethodologyContent(
                methodology({
                    checkpointsDone: null,
                    checkpointsTotal: null,
                    spiralsNote: null,
                    checkpoints: [],
                }),
            ),
        ).toBe(false);
    });
});

describe('checkpointBadge — статус пункта методики', () => {
    it('без окраски с сервера — цвет по статусу, как раньше', () => {
        expect(checkpointBadge(checkpoint({ status: 'done' })).tone).toBe('success');
        expect(checkpointBadge(checkpoint({ status: 'missed' })).tone).toBe('destructive');
        expect(checkpointBadge(checkpoint({ status: 'not_applicable' })).tone).toBe('muted');
    });

    it('окраска с сервера главнее статуса', () => {
        expect(checkpointBadge(checkpoint({ status: 'done', tone: 'bad' })).tone).toBe(
            'destructive',
        );
        expect(checkpointBadge(checkpoint({ status: 'missed', tone: 'good' })).tone).toBe(
            'success',
        );
        expect(checkpointBadge(checkpoint({ status: 'missed', tone: 'neutral' })).tone).toBe(
            'neutral',
        );
    });

    it('незнакомая окраска — цвет по статусу', () => {
        expect(checkpointBadge(rawCheckpoint({ status: 'missed', tone: 'warn' })).tone).toBe(
            'destructive',
        );
        expect(checkpointBadge(checkpoint({ status: 'missed', tone: null })).tone).toBe(
            'destructive',
        );
    });

    it('подпись — статус словами с сервера', () => {
        expect(
            checkpointBadge(checkpoint({ status: 'missed', statusTitle: 'Не дожал' })).title,
        ).toBe('Не дожал');
    });

    it('подписи с сервера нет — свои слова по статусу', () => {
        expect(checkpointBadge(checkpoint({ status: 'missed', statusTitle: '' })).title).toBe(
            'Пропущен',
        );
        expect(
            checkpointBadge(checkpoint({ status: 'not_applicable', statusTitle: undefined }))
                .title,
        ).toBe('Не относится к звонку');
    });

    it('пункт не проверен из-за сбоя: подпись и окраска с сервера, лишние поля не мешают', () => {
        const badge = checkpointBadge(
            rawCheckpoint({
                status: 'missed',
                statusTitle: 'Не проверено из-за сбоя',
                tone: 'neutral',
                kind: 'check',
                unchecked: true,
            }),
        );
        expect(badge).toEqual({ tone: 'neutral', title: 'Не проверено из-за сбоя' });
    });

    it('незнакомый статус: подпись с сервера, цвет нейтральный', () => {
        expect(
            checkpointBadge(
                rawCheckpoint({ status: 'disputed', statusTitle: 'Спорно', disputed: true }),
            ),
        ).toEqual({ tone: 'neutral', title: 'Спорно' });
    });

    it('незнакомый статус без подписи — бейджа нет (пустая подпись)', () => {
        expect(checkpointBadge(rawCheckpoint({ status: 'constructor', statusTitle: null }))).toEqual({
            tone: 'neutral',
            title: '',
        });
    });
});

describe('checkpointBadge — «нейтрально» с сервера и статус «не относится»', () => {
    it('«не относится» + нейтрально — тот же приглушённый цвет, что без окраски', () => {
        const plain = checkpointBadge(checkpoint({ status: 'not_applicable' })).tone;
        expect(checkpointBadge(checkpoint({ status: 'not_applicable', tone: 'neutral' })).tone).toBe(
            plain,
        );
        expect(plain).toBe('muted');
    });

    it('«не относится» + хорошо или плохо — окраска с сервера', () => {
        expect(checkpointBadge(checkpoint({ status: 'not_applicable', tone: 'good' })).tone).toBe(
            'success',
        );
        expect(checkpointBadge(checkpoint({ status: 'not_applicable', tone: 'bad' })).tone).toBe(
            'destructive',
        );
    });

    it('нейтрально у выполненного и пропущенного — нейтрально', () => {
        expect(checkpointBadge(checkpoint({ status: 'done', tone: 'neutral' })).tone).toBe(
            'neutral',
        );
        expect(checkpointBadge(checkpoint({ status: 'missed', tone: 'neutral' })).tone).toBe(
            'neutral',
        );
    });
});
