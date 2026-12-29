import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { EV_SERVICE_PLAN_CODE } from '@/modules/entities/EventPlan/type/event-plan-service-type';
import {
    EV_TYPE,
    type EventTask,
} from '@/modules/entities/EventTask/types/event-task-type';
import { EventCard } from '../components/EventCard';
import { EventListHeader } from '../components/EventListHeader';
import { EventListRow } from '../components/EventListRow';

const DEADLINE = '26 декабря 2026 14:00';

const getTask = (fields: Partial<EventTask> = {}): EventTask =>
    ({
        id: '31',
        name: 'Показать поиск по базе',
        type: EV_TYPE.LEARNING,
        eventType: EV_SERVICE_PLAN_CODE.LEARNING,
        deadline: DEADLINE,
        isExpired: 'no',
        ...fields,
    }) as EventTask;

const renderRow = (task: EventTask): string =>
    renderToStaticMarkup(
        createElement(
            'table',
            null,
            createElement(
                'tbody',
                null,
                createElement(EventListRow, {
                    index: 0,
                    task,
                    onReport: vi.fn(),
                }),
            ),
        ),
    );

const renderCard = (task: EventTask): string =>
    renderToStaticMarkup(createElement(EventCard, { task, onReport: vi.fn() }));

const count = (html: string, text: string): number =>
    html.split(text).length - 1;

describe('шапка списка', () => {
    it('две кнопки: загрузка СКАП по порталу — только в отчёте KPI', () => {
        const html = renderToStaticMarkup(
            createElement(EventListHeader, {
                onReload: vi.fn(),
                onCreate: vi.fn(),
            }),
        );
        expect(html).toContain('aria-label="Обновить список"');
        expect(html).toContain('Создать');
        expect(count(html, '<button')).toBe(2);
    });
});

describe('строка таблицы', () => {
    it('номер, название, тип, срок и статус', () => {
        const html = renderRow(getTask({ isExpired: 'yes' }));
        expect(html).toContain('>1.<');
        expect(html).toContain('Показать поиск по базе');
        expect(html).toContain('Обучение');
        expect(html).toContain(`>${DEADLINE}<`);
        // Статус в своей колонке, у срока он не повторяется.
        expect(count(html, 'просрочен')).toBe(1);
    });

    it('у задачи без срока статуса нет', () => {
        const html = renderRow(getTask({ deadline: '', isExpired: 'no' }));
        expect(html).toContain('без срока');
        expect(html).not.toContain('запланирован');
    });
});

describe('карточка', () => {
    it('тип, срок словами и название целиком в подсказке', () => {
        const html = renderCard(getTask({ isExpired: 'almost' }));
        expect(html).toContain('Обучение');
        expect(html).toContain(`скоро · ${DEADLINE}`);
        expect(html).toContain('title="Показать поиск по базе"');
    });
});

describe.each([
    ['строка', renderRow],
    ['карточка', renderCard],
])('кнопки: %s', (_, render) => {
    it('«Результативный» — последним, у правого края', () => {
        const html = render(getTask());
        const quiet = html.indexOf('Не очень');
        const main = html.indexOf('Результативный');
        expect(quiet).toBeGreaterThan(-1);
        expect(main).toBeGreaterThan(quiet);
        expect(count(html, '<button')).toBe(2);
    });
});
