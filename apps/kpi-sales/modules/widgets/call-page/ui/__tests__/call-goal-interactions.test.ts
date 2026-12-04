import {
    createElement,
    isValidElement,
    type ButtonHTMLAttributes,
    type ComponentProps,
    type MouseEvent,
    type ReactElement,
    type ReactNode,
} from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    criterion,
    failure,
    goal,
    goalCheckpoints,
    goalMethodology,
} from '../../lib/__tests__/call-goal.fixtures';
import { methodologyGroups } from '../../lib/call-methodology-groups';
import { CallShowInTextButton } from '../CallShowInTextButton';
import { CallBadgePill } from '../goal/CallBadgePill';
import { CallBadgeRow } from '../goal/CallBadgeRow';
import { CallBadgesCard } from '../goal/CallBadgesCard';
import { CallDisclosureButton } from '../goal/CallDisclosureButton';
import { CallGoalCard } from '../goal/CallGoalCard';
import { CallGoalCriteria } from '../goal/CallGoalCriteria';
import { CallGoalCriterionRow } from '../goal/CallGoalCriterionRow';
import { CallGoalLevelSection } from '../goal/CallGoalLevelSection';
import { CallMethodologyGroup } from '../goal/CallMethodologyGroup';
import { CallMethodologyGroups } from '../goal/CallMethodologyGroups';

/*
 * Нажатия на странице звонка «от цели». Среды с DOM (jsdom, testing-library)
 * в приложении нет и ставить её нельзя, поэтому нажатие — это вызов
 * настоящего обработчика `onClick` той кнопки, которую рисует компонент:
 * компоненты без хуков вызываются как функции, и по их дереву идём до
 * <button>. Состояние раскрытия между «рендерами» хранит заглушка
 * useOpenKeys (сам хук проверен в model/__tests__/use-open-keys.test.ts),
 * а результат смотрим в разметке react-dom/server.
 */

const openKeys = vi.hoisted(() => ({ current: null as Set<string> | null }));

vi.mock('../../model/use-open-keys', () => ({
    // Как у React: начальное раскрытие — один раз, дальше живёт между рендерами.
    useOpenKeys: (initial: readonly string[] = []) => {
        const keys = openKeys.current ?? new Set(initial);
        openKeys.current = keys;
        return {
            isOpen: (key: string) => keys.has(key),
            toggle: (key: string) => {
                const next = new Set(keys);
                if (next.has(key)) next.delete(key);
                else next.add(key);
                openKeys.current = next;
            },
        };
    },
}));

beforeEach(() => {
    openKeys.current = null;
});

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

/** Первый элемент данного типа в дереве, которое вернул компонент (без рендера). */
function findElement<P>(
    node: ReactNode,
    type: unknown,
    match: (props: P) => boolean = () => true,
): ReactElement<P> | null {
    if (Array.isArray(node)) {
        for (const child of node) {
            const found = findElement(child, type, match);
            if (found) return found;
        }
        return null;
    }
    if (!isValidElement<P & { children?: ReactNode }>(node)) return null;
    if (node.type === type && match(node.props)) return node;
    return findElement(node.props.children, type, match);
}

/** Нажатие: обработчик кнопки, как его вызвал бы браузер (событие обработчикам не нужно). */
function click(button: ReactElement<ButtonProps> | null): void {
    expect(button).not.toBeNull();
    button?.props.onClick?.({} as MouseEvent<HTMLButtonElement>);
}

/** Кнопка заголовка раздела (уровня или группы) — по дереву раздела. */
function headerButton(section: ReactNode): ReactElement<ButtonProps> | null {
    const header = findElement<ComponentProps<typeof CallDisclosureButton>>(
        section,
        CallDisclosureButton,
    );
    return header && findElement<ButtonProps>(CallDisclosureButton(header.props), 'button');
}

const expanded = (markup: string): string[] =>
    [...markup.matchAll(/aria-expanded="(true|false)"/g)].map(match => match[1] ?? '');
const render = (element: ReactElement): string => renderToStaticMarkup(element);
const noop = () => undefined;

describe('уровни цели — нажатие на заголовок', () => {
    const props = { goal: goal(), onOpenHighlight: noop };
    const criteria = () => render(createElement(CallGoalCriteria, props));
    const clickLevel = (code: string) => {
        const section = findElement<ComponentProps<typeof CallGoalLevelSection>>(
            CallGoalCriteria(props),
            CallGoalLevelSection,
            sectionProps => sectionProps.level.code === code,
        );
        click(headerButton(section && CallGoalLevelSection(section.props)));
    };

    it('раскрывает свёрнутый уровень и сворачивает его обратно', () => {
        // Сначала раскрыт уровень прокола — младший.
        let markup = criteria();
        expect(expanded(markup)).toEqual(['false', 'true']);
        expect(markup).not.toContain('Дата оплаты названа');

        clickLevel('max');
        markup = criteria();
        expect(expanded(markup)).toEqual(['true', 'true']);
        expect(markup).toContain('Дата оплаты названа');
        expect(markup).toContain('aria-controls="call-goal-level-0"');
        expect(markup).toContain('id="call-goal-level-0"');

        clickLevel('max');
        markup = criteria();
        expect(expanded(markup)).toEqual(['false', 'true']);
        expect(markup).not.toContain('Дата оплаты названа');
    });

    it('сворачивает раскрытый сразу уровень прокола', () => {
        clickLevel('min');
        const markup = criteria();
        expect(expanded(markup)).toEqual(['false', 'false']);
        expect(markup).not.toContain('Клиент обещал ответ на следующем звонке');
    });
});

describe('группы пунктов — нажатие на заголовок', () => {
    const groups = methodologyGroups(goalMethodology()) ?? [];
    const props = { groups, onOpenHighlight: noop };
    const list = () => render(createElement(CallMethodologyGroups, props));
    const clickGroup = (title: string) => {
        const group = findElement<ComponentProps<typeof CallMethodologyGroup>>(
            CallMethodologyGroups(props),
            CallMethodologyGroup,
            groupProps => groupProps.group.title === title,
        );
        click(headerButton(group && CallMethodologyGroup(group.props)));
    };

    it('раскрывает группу, пункты появляются, повторное нажатие сворачивает', () => {
        let markup = list();
        expect(expanded(markup)).toEqual(['false', 'false', 'false']);
        expect(markup).not.toContain('Выяснил рабочие задачи клиента');

        clickGroup('Выяснение задач');
        markup = list();
        expect(expanded(markup)).toEqual(['true', 'false', 'false']);
        expect(markup).toContain('Выяснил рабочие задачи клиента');
        expect(markup).toContain('id="call-methodology-group-0"');
        expect(markup).not.toContain('Перебивал клиента');

        clickGroup('Выяснение задач');
        markup = list();
        expect(expanded(markup)).toEqual(['false', 'false', 'false']);
        expect(markup).not.toContain('Выяснил рабочие задачи клиента');
    });
});

describe('плашка бейджа — переход к цитате', () => {
    const pillOf = (onOpenHighlight: (id: string | null) => void, hasHighlight: boolean) => {
        const card = CallBadgesCard({ checkpoints: goalCheckpoints(), onOpenHighlight });
        const row = findElement<ComponentProps<typeof CallBadgeRow>>(
            card,
            CallBadgeRow,
            rowProps => rowProps.title === 'Про менеджера',
        );
        return findElement<ComponentProps<typeof CallBadgePill>>(
            row && CallBadgeRow(row.props),
            CallBadgePill,
            pillProps => (pillProps.pill.highlightId !== null) === hasHighlight,
        );
    };

    it('нажатие на плашку с местом в разговоре открывает это место', () => {
        const onOpenHighlight = vi.fn();
        const pill = pillOf(onOpenHighlight, true);
        click(findElement<ButtonProps>(pill && CallBadgePill(pill.props), 'button'));
        expect(onOpenHighlight).toHaveBeenCalledTimes(1);
        expect(onOpenHighlight).toHaveBeenCalledWith('methodology-1');
    });

    it('плашка без места в разговоре — не кнопка', () => {
        const pill = pillOf(noop, false);
        expect(pill).not.toBeNull();
        expect(findElement<ButtonProps>(pill && CallBadgePill(pill.props), 'button')).toBeNull();
    });
});

describe('критерий цели — свой «Показать в разговоре»', () => {
    it('нажатие открывает место критерия', () => {
        const onOpenHighlight = vi.fn();
        const row = CallGoalCriterionRow({
            criterion: criterion({ highlightId: 'methodology-2' }),
            onOpenHighlight,
        });
        const show = findElement<ComponentProps<typeof CallShowInTextButton>>(
            row,
            CallShowInTextButton,
        );
        click(findElement<ButtonProps>(show && CallShowInTextButton(show.props), 'button'));
        expect(onOpenHighlight).toHaveBeenCalledWith('methodology-2');
    });

    it('у цели без причин переходы в карточке — от критериев', () => {
        const markup = render(
            createElement(CallGoalCard, {
                goal: goal({ mainFailure: failure({ causes: [], circumstances: false }) }),
                onOpenHighlight: noop,
            }),
        );
        expect(markup).not.toContain('За счёт чего');
        // Раскрыт уровень прокола: у обоих его критериев есть место в разговоре.
        expect(markup.split('Показать в разговоре').length - 1).toBe(2);
    });

    it('критерий без места в разговоре — без перехода', () => {
        const row = CallGoalCriterionRow({
            criterion: criterion({ highlightId: null }),
            onOpenHighlight: noop,
        });
        const show = findElement<ComponentProps<typeof CallShowInTextButton>>(
            row,
            CallShowInTextButton,
        );
        expect(show && CallShowInTextButton(show.props)).toBeNull();
    });
});
