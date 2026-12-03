import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { CallPageDto, CallPageGoalDto } from '@/modules/entities/call-page';
import {
    failure,
    goal,
    goalCheckpoints,
    goalGroups,
    goalMethodology,
    minLevel,
} from '../../lib/__tests__/call-goal.fixtures';
import {
    callPage,
    callView,
    checkpoint,
    methodology,
} from '../../lib/__tests__/call-page-view.fixtures';
import { CallMethodologyCard } from '../CallMethodologyCard';
import { CallPageView } from '../CallPageView';
import { CallBadgesCard } from '../goal/CallBadgesCard';
import { CallGoalCard } from '../goal/CallGoalCard';

// Переключатель темы к раскладке отношения не имеет — заглушка.
vi.mock('@workspace/theme', () => ({ ThemeTogglePanel: () => null }));

/*
 * Раскладка «от цели»: цель, бейджи, пункты по группам — только при виде
 * goal и цели или группах в ответе. В остальных случаях страница та же,
 * что раньше.
 */

const noop = () => undefined;
const render = (element: ReturnType<typeof createElement>): string =>
    renderToStaticMarkup(element);
const noNull = (markup: string) => {
    expect(markup).not.toContain('null');
    expect(markup).not.toContain('NaN');
    expect(markup).not.toContain('undefined');
};
const count = (markup: string, part: string): number => markup.split(part).length - 1;
/** Что идёт раньше в разметке: индексы частей строго растут. */
const expectOrder = (markup: string, parts: string[]) => {
    const positions = parts.map(part => markup.indexOf(part));
    expect(positions.every(position => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
};

const page = (patch: Partial<CallPageDto> = {}) =>
    render(createElement(CallPageView, { data: callPage(patch), audioSrc: '/audio' }));
const goalCard = (value: CallPageGoalDto) =>
    render(createElement(CallGoalCard, { goal: value, onOpenHighlight: noop }));

/** Страница в полной раскладке — с другой меткой вида разбора. */
const asFull = (markup: string) =>
    markup.replace('data-call-view-mode="goal"', 'data-call-view-mode="full"');

describe('CallPageView — раскладка «от цели» с целью', () => {
    const markup = page({
        methodology: goalMethodology(),
        view: callView({ mode: 'goal' }),
    });

    it('сверху вниз: цель, бейджи, суть, итоги, методика по группам, разделы', () => {
        expectOrder(markup, [
            'Цель презентации',
            'Бейджи',
            'Суть и оценка',
            'Итоги разговора',
            'Методика Полянского',
            'Разделы разговора',
        ]);
    });

    it('плашки уровней рядом с заголовком цели, с числами', () => {
        expect(markup).toContain('Цель-максимум: не достигнута · 2 из 4');
        expect(markup).toContain('Цель-минимум: не достигнута · 4 из 6');
    });

    it('главный прокол и «за счёт чего»', () => {
        expect(markup).toContain('Главный прокол · Цель-минимум');
        expect(markup).toContain('Не договорился, что клиент ответит на следующем звонке');
        expect(markup).toContain('За счёт чего:');
        expect(markup).toContain('Не спросил, когда директор примет решение');
    });

    it('группы пунктов свёрнуты, «Прочие пункты» последними', () => {
        expectOrder(markup, ['Выяснение задач', 'Слова клиента', 'Прочие пункты']);
        expect(markup).not.toContain('Выяснил рабочие задачи клиента');
        expect(markup).not.toContain('Поблагодарил за время');
        expect(markup).toContain('выполнено 1 из 2');
    });

    it('раскрыт только уровень главного прокола', () => {
        // Свёрнуты: три группы и старший уровень.
        expect(count(markup, 'aria-expanded="false"')).toBe(4);
        expect(count(markup, 'aria-expanded="true"')).toBe(1);
        expect(markup).toContain('Клиент обещал ответ на следующем звонке');
        expect(markup).not.toContain('Дата оплаты названа');
    });

    it('без «null», «NaN» и «undefined»', () => {
        noNull(markup);
    });
});

describe('CallPageView — вид goal без цели, но с группами', () => {
    const markup = page({
        methodology: goalMethodology({ goal: undefined }),
        view: callView({ mode: 'goal' }),
    });

    it('карточки цели нет, раскладка начинается с бейджей', () => {
        expect(markup).not.toContain('Цель презентации');
        expect(markup).not.toContain('Главный прокол');
        expect(markup).not.toContain('Критерии');
        expectOrder(markup, ['Бейджи', 'Суть и оценка', 'Методика Полянского']);
    });

    it('пункты по группам, свёрнутыми', () => {
        expect(markup).toContain('Выяснение задач');
        expect(markup).toContain('Прочие пункты');
        expect(markup).not.toContain('Выяснил рабочие задачи клиента');
        expect(count(markup, 'aria-expanded="false"')).toBe(3);
        noNull(markup);
    });
});

describe('CallPageView — когда раскладка «от цели» не включается', () => {
    it('вид goal, но нет ни цели, ни групп (старый разбор) — как полная', () => {
        const goalMarkup = page({ view: callView({ mode: 'goal' }) });
        expect(goalMarkup).toContain('data-call-view-mode="goal"');
        expect(asFull(goalMarkup)).toBe(page({ view: callView() }));
    });

    it('вид goal, пункты с бейджами, но без цели и групп — как полная', () => {
        const plain = methodology({ checkpoints: goalCheckpoints() });
        expect(asFull(page({ methodology: plain, view: callView({ mode: 'goal' }) }))).toBe(
            page({ methodology: plain, view: callView() }),
        );
    });

    it('другой вид — как раньше, даже если цель и группы пришли', () => {
        const withGoal = page({ methodology: goalMethodology(), view: callView() });
        const withoutGoal = page({
            methodology: goalMethodology({ goal: undefined, groups: undefined }),
            view: callView(),
        });
        expect(withGoal).toBe(withoutGoal);
        expect(withGoal).not.toContain('Бейджи');
        expect(withGoal).not.toContain('Главный прокол');
        expect(withGoal).toContain('Выяснил рабочие задачи клиента');
    });

    it('без вида разбора (старый сервер) — как раньше', () => {
        const markup = page({ methodology: goalMethodology() });
        expect(markup).toContain('data-call-view-mode="full"');
        expect(markup).not.toContain('Цель презентации');
    });
});

describe('CallPageView — числа выключены порталом', () => {
    // Сервер прислал числа — страница всё равно их не печатает.
    const markup = page({
        methodology: goalMethodology(),
        view: callView({ mode: 'goal', summaryNumber: false }),
    });

    it('плашки уровней без «N из M»', () => {
        expect(markup).toContain('>Цель-максимум: не достигнута<');
        expect(markup).toContain('>Цель-минимум: не достигнута<');
        expect(markup).not.toContain('2 из 4');
        expect(markup).not.toContain('4 из 6');
    });

    it('отметки групп словами, без чисел', () => {
        expect(markup).toContain('есть пропуски');
        expect(markup).toContain('есть ошибки');
        expect(markup).not.toContain('выполнено');
        expect(markup).not.toContain('Выполнено пунктов');
        noNull(markup);
    });
});

describe('CallGoalCard — уровни и главный прокол', () => {
    it('уровень один — одна плашка, прокол без названия уровня, уровень раскрыт', () => {
        const markup = goalCard(goal({ levels: [minLevel()] }));
        expect(count(markup, 'Цель-минимум: ')).toBe(1);
        expect(markup).not.toContain('Цель-максимум');
        expect(markup).toContain('Главный прокол<');
        expect(markup).not.toContain('Главный прокол ·');
        expect(count(markup, 'aria-expanded="true"')).toBe(1);
        expect(markup).toContain('главный прокол');
    });

    it('два уровня без прокола — раскрыт первый', () => {
        const markup = goalCard(goal({ mainFailure: null }));
        expect(markup).toContain('Дата оплаты названа');
        expect(markup).not.toContain('Клиент обещал ответ на следующем звонке');
        expect(markup).not.toContain('Главный прокол');
    });

    it('обстоятельства клиента — спокойная строка вместо причин', () => {
        const markup = goalCard(goal({ mainFailure: failure({ causes: [], circumstances: true }) }));
        expect(markup).toContain(
            'Ошибок менеджера по методике не найдено: критерий не выполнен по обстоятельствам клиента',
        );
        expect(markup).not.toContain('За счёт чего');
    });

    it('причин нет и не обстоятельства — ни списка, ни строки', () => {
        const markup = goalCard(goal({ mainFailure: failure({ causes: [], circumstances: false }) }));
        expect(markup).toContain('Не договорился, что клиент ответит на следующем звонке');
        expect(markup).not.toContain('За счёт чего');
        expect(markup).not.toContain('обстоятельствам клиента');
    });

    it('первопричина выделена, у причины с местом — переход в разговор', () => {
        const markup = goalCard(goal());
        expect(markup).toContain('border-l-4 border-destructive');
        expect(count(markup, 'border-l-4 border-destructive')).toBe(1);
        expectOrder(markup, ['Не спросил, когда директор примет решение', 'Не выяснил бюджет']);
        expect(markup).toContain('Показать в разговоре');
    });

    it('отметки критериев читаются и без цвета', () => {
        const markup = goalCard(goal());
        expect(markup).toContain('✓');
        expect(markup).toContain('✕');
        expect(markup).toContain('не выполнен:');
    });
});

describe('CallBadgesCard — бейджи', () => {
    const card = (checkpoints = goalCheckpoints()) =>
        render(createElement(CallBadgesCard, { checkpoints, onOpenHighlight: noop }));

    it('две строки: про клиента и про менеджера', () => {
        const markup = card();
        expectOrder(markup, [
            'Про клиента',
            'Хочет работать с нами',
            'Про менеджера',
            'Выяснил задачи',
            'Цена с выгодой — не сделано',
            'Перебивал',
        ]);
    });

    it('плашка с местом в разговоре — кнопка, без места — просто плашка', () => {
        const markup = card();
        expect(count(markup, '<button')).toBe(1);
        expect(markup).toContain('title="Показать в разговоре"');
    });

    it('пустая строка не рисуется', () => {
        const markup = card([checkpoint({ badge: 'Выяснил задачи' })]);
        expect(markup).toContain('Про менеджера');
        expect(markup).not.toContain('Про клиента');
    });

    it('плашек нет — карточки нет', () => {
        expect(card([checkpoint(), checkpoint({ badge: 'Спорно', disputed: true })])).toBe('');
    });
});

describe('CallMethodologyCard — пункты по группам', () => {
    const card = (value: ReturnType<typeof methodology>, grouped: boolean) =>
        render(
            createElement(CallMethodologyCard, {
                methodology: value,
                onOpenHighlight: noop,
                grouped,
            }),
        );

    it('групп нет — список, как раньше', () => {
        const plain = methodology({ checkpoints: goalCheckpoints() });
        expect(card(plain, true)).toBe(card(plain, false));
    });

    it('не в раскладке «от цели» группы не применяются', () => {
        expect(card(goalMethodology(), false)).toContain('Выяснил рабочие задачи клиента');
        expect(card(goalMethodology(), false)).not.toContain('Прочие пункты');
    });

    it('все группы без названия — плоский список, как в полном виде', () => {
        const untitled = goalMethodology({
            groups: goalGroups().map(group => ({ ...group, title: null })),
        });
        expect(card(untitled, true)).toBe(card(untitled, false));
        expect(card(untitled, true)).not.toContain('Прочие пункты');
    });

    it('одна группа с названием и пункты без группы — аккордеон с «Прочими пунктами»', () => {
        const markup = card(
            goalMethodology({ groups: [{ code: 'needs', title: 'Выяснение задач' }] }),
            true,
        );
        expectOrder(markup, ['Выяснение задач', 'Прочие пункты']);
        expect(count(markup, 'aria-expanded="false"')).toBe(2);
        expect(markup).not.toContain('Выяснил рабочие задачи клиента');
    });
});

describe('CallPageView — вид goal, группы без названий', () => {
    it('раскладка «от цели» есть, а пункты методики — плоским списком', () => {
        const markup = page({
            methodology: goalMethodology({
                goal: undefined,
                groups: goalGroups().map(group => ({ ...group, title: null })),
            }),
            view: callView({ mode: 'goal' }),
        });
        expect(markup).toContain('Бейджи');
        expect(markup).toContain('Выяснил рабочие задачи клиента');
        expect(markup).not.toContain('Прочие пункты');
        expect(markup).not.toContain('aria-expanded');
    });
});

describe('CallGoalCard — цель не определена', () => {
    const neutral = 'Цель не определена: не все критерии удалось оценить';

    it('нейтральная окраска — строка с сервера под заголовком', () => {
        const markup = goalCard(goal({ tone: 'neutral', statusTitle: neutral }));
        expectOrder(markup, ['Цель презентации', neutral, 'Критерии']);
    });

    it('другая окраска — строки нет', () => {
        expect(goalCard(goal())).not.toContain('Цель не достигнута');
        expect(goalCard(goal({ tone: 'good', statusTitle: neutral }))).not.toContain(neutral);
    });
});

describe('CallBadgesCard — плашка с переходом видна без наведения', () => {
    const markup = render(
        createElement(CallBadgesCard, { checkpoints: goalCheckpoints(), onOpenHighlight: noop }),
    );

    it('стрелка только у плашки с местом в разговоре', () => {
        expect(count(markup, '<svg')).toBe(1);
        expectOrder(markup, ['<button', 'Выяснил задачи', '<svg', '</button>']);
    });

    it('для экранного чтения — «…: показать в разговоре»', () => {
        expect(markup).toContain('aria-label="Выяснил задачи: показать в разговоре"');
    });
});
