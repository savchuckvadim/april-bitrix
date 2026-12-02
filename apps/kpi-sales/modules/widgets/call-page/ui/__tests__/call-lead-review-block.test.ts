import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { CallReview } from '@/modules/entities/call-review';
import type { CallLeadReviewState } from '../../model/use-call-lead-review';
import { CallLeadReviewBlock } from '../review/CallLeadReviewBlock';

/*
 * «Оценка руководителя» при скрытых видом разбора оценках: ни оценки AI в
 * вопросе, ни своей оценки 1–10 (прежнюю сервер сохраняет сам), у коллег
 * оценок нет.
 */

const colleague = (leaderScore: number | null): CallReview => ({
    authorName: 'Анна Смирнова',
    authorRole: 'leader',
    agree: true,
    leaderScore,
    aiScore: null,
    items: [],
    comment: '',
    createdAt: '2026-11-30T10:00:00.000Z',
});

const state = (colleagues: CallReview[] = []): CallLeadReviewState => ({
    view: {
        viewer: {
            name: 'Иван Петров',
            role: 'leader',
            canReview: true,
            expiresAt: '2026-12-08T10:00:00.000Z',
        },
        mine: null,
        colleagues,
    },
    draft: { agree: null, leaderScore: null, comment: '', items: [] },
    edit: () => undefined,
    marks: null,
    save: { status: 'idle' },
    submit: async () => undefined,
    changed: false,
});

const block = (props: { aiScore: number | null; hideScores: boolean; review?: CallLeadReviewState }) =>
    renderToStaticMarkup(
        createElement(CallLeadReviewBlock, {
            review: props.review ?? state(),
            aiScore: props.aiScore,
            hideScores: props.hideScores,
        }),
    );

describe('CallLeadReviewBlock — оценки скрыты или видны', () => {
    it('оценки видны — вопрос с оценкой AI и своя оценка 1–10', () => {
        const markup = block({ aiScore: 6, hideScores: false });
        expect(markup).toContain('Согласны с оценкой AI (6 из 10)?');
        expect(markup).toContain('Ваша оценка');
    });

    it('оценки скрыты — вопрос без числа, своей оценки нет', () => {
        const markup = block({ aiScore: null, hideScores: true });
        expect(markup).toContain('Согласны с разбором AI?');
        expect(markup).not.toContain('Ваша оценка');
        expect(markup).not.toContain('из 10');
        expect(markup).not.toContain('null');
    });

    it('оценка коллеги не пришла — без «оценка … из 10»', () => {
        const markup = block({
            aiScore: null,
            hideScores: true,
            review: state([colleague(null)]),
        });
        expect(markup).toContain('Анна Смирнова');
        expect(markup).not.toContain('из 10');
        expect(markup).not.toContain('null');
    });
});

describe('CallLeadReviewBlock — слова об оценке или о разборе', () => {
    const disagreeing: CallReview = {
        ...colleague(null),
        authorName: 'Олег Иванов',
        agree: false,
    };

    it('оценки видны — прежние слова: «оценили звонок», «с оценкой AI»', () => {
        const markup = block({
            aiScore: 6,
            hideScores: false,
            review: state([colleague(7), disagreeing]),
        });
        expect(markup).toContain('как бы вы оценили звонок и почему');
        expect(markup).toContain('>согласен с оценкой AI<');
        expect(markup).toContain('>не согласен с оценкой AI<');
        expect(markup).not.toContain('с разбором AI<');
    });

    it('оценки скрыты — о разборе AI, ни слова об оценке', () => {
        const markup = block({
            aiScore: null,
            hideScores: true,
            review: state([colleague(null), disagreeing]),
        });
        expect(markup).toContain('Что разбор понял верно, а что нет и почему.');
        expect(markup).toContain('>согласен с разбором AI<');
        expect(markup).toContain('>не согласен с разбором AI<');
        expect(markup).not.toContain('оценкой AI');
        expect(markup).not.toContain('оценили звонок');
    });
});
