import { describe, expect, it } from 'vitest';
import { hasSectionContent, shapeCallPage, shapeSections } from '../call-page-shape';
import { callPage, callView, methodology, section } from './call-page-view.fixtures';

/*
 * Скрытое убирает сервер; страница ещё раз прикладывает то же правило, чтобы
 * скрытое не показалось и не оставалось пустых разделов. Без вида разбора
 * карточка та же.
 */

describe('shapeCallPage — ничего не скрыто', () => {
    it('карточка не меняется', () => {
        const page = callPage();
        expect(shapeCallPage(page, callView())).toEqual(page);
    });
});

describe('shapeCallPage — скрыты оценки', () => {
    const shaped = shapeCallPage(callPage(), callView({ hideScores: true }));

    it('нет итоговой, взвешенной оценки, соответствия скрипту и пояснения', () => {
        expect(shaped.score).toMatchObject({
            score: null,
            weightedScore: null,
            scriptCompliance: null,
            explanation: null,
        });
    });

    it('пометки о срочности и неполном разборе остаются', () => {
        expect(shaped.score.coachingTitle).toBe('Срочно на разбор');
    });

    it('у разделов нет оценок, сами разделы с текстом остаются', () => {
        expect(shaped.sections).toHaveLength(1);
        expect(shaped.sections[0]?.score).toBeNull();
        expect(shaped.sections[0]?.analysis).toBe('Показал продукт без выгод.');
    });

    it('раздел, где была только оценка, пропадает целиком', () => {
        const onlyScore = section({
            title: 'Приветствие',
            analysis: null,
            asWas: null,
            weaknesses: null,
            advice: null,
            alternatives: [],
        });
        const page = shapeCallPage(
            callPage({ sections: [onlyScore, section()] }),
            callView({ hideScores: true }),
        );
        expect(page.sections.map(item => item.title)).toEqual(['Презентация']);
    });
});

describe('shapeCallPage — рекомендации не отданы', () => {
    const shaped = shapeCallPage(callPage(), callView({ recommendationsShown: false }));

    it('нет рекомендаций, «что потренировать» и пометки о срочности', () => {
        expect(shaped.recommendations).toEqual([]);
        expect(shaped.employeeRecommendations).toBeNull();
        expect(shaped.score.coachingTitle).toBeNull();
    });

    it('в разделах нет «как стоило» и вариантов фраз, оценка остаётся', () => {
        expect(shaped.sections[0]).toMatchObject({ advice: null, alternatives: [], score: 6 });
    });
});

describe('shapeCallPage — скрыт общий разбор', () => {
    it('разделов нет совсем', () => {
        expect(shapeCallPage(callPage(), callView({ hideBase: true })).sections).toEqual([]);
    });
});

describe('shapeCallPage — без числа в сводке методики', () => {
    it('нет «выполнено N из M» и счёта связок, пункты остаются', () => {
        const shaped = shapeCallPage(callPage(), callView({ summaryNumber: false }));
        expect(shaped.methodology).toMatchObject({
            checkpointsDone: null,
            checkpointsTotal: null,
            spiralsNote: null,
        });
        expect(shaped.methodology?.checkpoints).toHaveLength(1);
    });

    it('методики нет — и не появляется', () => {
        const shaped = shapeCallPage(
            callPage({ methodology: null }),
            callView({ summaryNumber: false }),
        );
        expect(shaped.methodology).toBeNull();
    });

    it('с числом — методика как есть', () => {
        const page = callPage({ methodology: methodology() });
        expect(shapeCallPage(page, callView()).methodology).toBe(page.methodology);
    });
});

describe('shapeSections / hasSectionContent — пустые разделы', () => {
    const empty = section({
        score: null,
        analysis: null,
        asWas: '   ',
        weaknesses: null,
        advice: null,
        alternatives: [],
    });

    it('раздел с одним названием — без содержимого', () => {
        expect(hasSectionContent(empty)).toBe(false);
    });

    it('оценка без текста — содержимое есть', () => {
        expect(hasSectionContent({ ...empty, score: 4 })).toBe(true);
    });

    it('один вариант фразы — содержимое есть', () => {
        expect(hasSectionContent({ ...empty, alternatives: ['«Что важно?»'] })).toBe(true);
    });

    it('ничего не скрыто — раздел с одним названием остаётся, как раньше', () => {
        expect(shapeSections([empty, section()], callView())).toEqual([empty, section()]);
    });

    it('скрыты оценки — раздел с одним названием не показывается', () => {
        expect(
            shapeSections([empty, section()], callView({ hideScores: true })).map(
                item => item.title,
            ),
        ).toEqual(['Презентация']);
    });

    it('рекомендации не отданы — раздел с одним названием не показывается', () => {
        expect(shapeSections([empty], callView({ recommendationsShown: false }))).toEqual([]);
    });

    it('скрыто только число в сводке методики — разделы не трогаются', () => {
        expect(shapeSections([empty], callView({ summaryNumber: false }))).toEqual([empty]);
    });

    it('раздел, где были только советы, пропадает без рекомендаций', () => {
        const adviceOnly = section({
            score: null,
            analysis: null,
            asWas: null,
            weaknesses: null,
        });
        expect(shapeSections([adviceOnly], callView({ recommendationsShown: false }))).toEqual([]);
    });
});
