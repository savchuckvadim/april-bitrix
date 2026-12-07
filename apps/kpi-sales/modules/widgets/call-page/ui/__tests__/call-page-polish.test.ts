import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { CallPageDto } from '@/modules/entities/call-page';
import {
    criterion,
    failure,
    goal,
    goalMethodology,
    minLevel,
} from '../../lib/__tests__/call-goal.fixtures';
import { callPage, callView, checkpoint } from '../../lib/__tests__/call-page-view.fixtures';
import { CallCheckpointRow } from '../CallCheckpointRow';
import { CallPageView } from '../CallPageView';
import { CallBadgesCard } from '../goal/CallBadgesCard';
import { CallGoalCard } from '../goal/CallGoalCard';

vi.mock('@workspace/theme', () => ({ ThemeTogglePanel: () => null }));

/*
 * Страница разбора «от цели» чище: подпись цитаты у невыполненного, без
 * повтора критериев цели в методике, короткие списки на коротких звонках,
 * шапка, по которой звонок находится.
 */

const noop = () => undefined;
const NEAREST = 'Ближайшее место в разговоре:';
const page = (patch: Partial<CallPageDto> = {}) =>
    renderToStaticMarkup(createElement(CallPageView, { data: callPage(patch), audioSrc: '/a' }));

describe('цитата под невыполненным пунктом', () => {
    const row = (patch: Parameters<typeof checkpoint>[0]) =>
        renderToStaticMarkup(
            createElement('ul', null, createElement(CallCheckpointRow, {
                checkpoint: checkpoint({ quote: 'Хорошо, спасибо большое тогда', ...patch }),
                onOpenHighlight: noop,
            })),
        );

    it('пропущенный пункт — подпись перед цитатой', () => {
        const markup = row({ status: 'missed' });
        expect(markup.indexOf(NEAREST)).toBeLessThan(markup.indexOf('«Хорошо'));
    });

    it('выполненный — без подписи', () => {
        expect(row({})).not.toContain(NEAREST);
    });

    it('невыполненный критерий цели — тоже с подписью', () => {
        const markup = renderToStaticMarkup(
            createElement(CallGoalCard, { goal: goal(), onOpenHighlight: noop }),
        );
        expect(markup).toContain(NEAREST);
        expect(markup).toContain('«Наберу вас на следующей неделе»');
    });
});

describe('критерии цели не повторяются в методике', () => {
    it('пункт-критерий в группах методики не появляется', () => {
        const withCriterion = goalMethodology({
            goal: goal({
                levels: [
                    minLevel({
                        criteria: [
                            criterion({ title: 'Назвал цену с выгодой', highlightId: null }),
                            criterion({ title: 'Выяснил рабочие задачи клиента', highlightId: null }),
                        ],
                    }),
                ],
            }),
        });
        const markup = page({ methodology: withCriterion, view: callView({ mode: 'goal' }) });
        // Группа «Выяснение задач» целиком из критериев — её нет; другие на месте.
        expect(markup).not.toContain('Выяснение задач');
        expect(markup).toContain('Слова клиента');
    });
});

describe('короткие списки на коротких звонках', () => {
    it('причин прокола больше двух — первые две и «ещё N»', () => {
        const causes = ['Первая', 'Вторая', 'Третья', 'Четвёртая'].map(text => ({
            text,
            quote: null,
            highlightId: null,
        }));
        const markup = renderToStaticMarkup(
            createElement(CallGoalCard, {
                goal: goal({ mainFailure: failure({ causes }) }),
                onOpenHighlight: noop,
            }),
        );
        expect(markup).toContain('Вторая');
        expect(markup).not.toContain('Третья');
        expect(markup).toContain('ещё 2');
    });

    it('плашек «не сделано» больше четырёх — четыре и «ещё N»', () => {
        const checkpoints = ['А', 'Б', 'В', 'Г', 'Д'].map(badge =>
            checkpoint({ badge, status: 'missed', statusTitle: 'Пропущен' }),
        );
        const markup = renderToStaticMarkup(
            createElement(CallBadgesCard, { checkpoints, onOpenHighlight: noop }),
        );
        expect(markup).toContain('Г — не сделано');
        expect(markup).not.toContain('Д — не сделано');
        expect(markup).toContain('ещё 1');
    });
});

describe('шапка', () => {
    it('сделка в Битрикс24 — кнопкой; номера и клиента нет, пока бэк их не шлёт', () => {
        const base = callPage();
        const markup = page({ call: { ...base.call, crmUrl: 'https://b24.example/crm/deal/1/' } });
        expect(markup).toContain('Открыть в Битрикс24');
        expect(markup).not.toContain('Разбор №');
    });

    it('номер и клиент пришли — в шапке', () => {
        const base = callPage();
        const markup = page({
            call: { ...base.call, transcriptionId: '4806', client: 'ООО «Ромашка»' },
        });
        expect(markup).toContain('Разбор № 4806 · ООО «Ромашка»');
    });
});
