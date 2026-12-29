import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import type { BXTask, BXUser } from '@workspace/bx';
import { describe, expect, it, vi } from 'vitest';
import { type AppStore, setupStore } from '@/modules/app/model/store';
import { eventPlanServiceActions } from '@/modules/entities/EventPlan';
import { eventServiceTaskActions } from '@/modules/entities/EventServiceTask';
import { toEventTasks } from '@/modules/entities/EventServiceTask/lib/service-tasks';
import { departmentActions } from '@/modules/features/Departament';
import { serviceSignalActions } from '@/modules/features/ServiceSiganal';
import { eventActions } from '@/modules/processes/event';
import { getEmptyErrors } from '@/modules/processes/event/lib/event-errors';
import { EventItemResultType } from '../../model/EventItemSlice';
import { getResultMenu } from '../../model/EventItemThunk';
import EventItem from '../EventItem';

const CHECK_LIST = vi.hoisted(() => [
    { ID: '1', PARENT_ID: 0, TITLE: 'BX_CHECKLIST_1', IS_COMPLETE: 'N' },
    { ID: '11', PARENT_ID: '1', TITLE: 'Позвонить', IS_COMPLETE: 'Y' },
    { ID: '12', PARENT_ID: '1', TITLE: 'Показать', IS_COMPLETE: 'N' },
]);

vi.mock('@/modules/features/ServiceSiganal/api/checklist-api', () => ({
    fetchCheckListItems: async () => CHECK_LIST,
}));
// Поле контакта — отдельная работа: форме важно лишь, где оно стоит.
vi.mock('@/modules/entities/EventContact', async importOriginal => ({
    ...(await importOriginal<object>()),
    EventContact: ({ type }: { type: string }) => `[контакт:${type}]`,
}));

const CALLS_GROUP = 45;
const SIGNALS_GROUP = 9;
const SIGNAL_TEXT = 'Клиент не заходил две недели';

const getTask = (title: string, groupId: number, description = '') =>
    toEventTasks(
        [
            {
                id: 900,
                title,
                description,
                groupId,
                deadline: '2027-01-15T10:30:00+03:00',
            } as unknown as BXTask,
        ],
        setupStore().getState().eventPlanService.type.items,
        [SIGNALS_GROUP],
    )[0];

const LEARNING = getTask('Обучение: сдача отчёта', CALLS_GROUP);
const SIGNAL = getTask(
    'Сервисный сигнал: вернуть клиента',
    SIGNALS_GROUP,
    SIGNAL_TEXT,
);

const openForm = async (
    type: EventItemResultType,
    task: typeof LEARNING | null,
): Promise<AppStore> => {
    const store = setupStore();
    store.dispatch(
        eventServiceTaskActions.setReportedGroups({
            calls: CALLS_GROUP,
            signals: [SIGNALS_GROUP],
        }),
    );
    store.dispatch(
        departmentActions.setDefaultParticipants({
            domain: 'test.example.com',
            currentUser: { ID: 7, NAME: 'Анна', LAST_NAME: 'Белова' } as BXUser,
        }),
    );
    await store.dispatch(getResultMenu(type, task));
    return store;
};

const render = (store: AppStore): string =>
    renderToStaticMarkup(
        createElement(Provider, { store, children: createElement(EventItem) }),
    );

const count = (html: string, text: string): number =>
    html.split(text).length - 1;

describe('форма отчёта', () => {
    it('новое событие: об инициативе и контакте спрашивает только план', async () => {
        const html = render(await openForm(EventItemResultType.NEW, null));

        expect(html).toContain('Новое событие');
        expect(count(html, 'aria-pressed="false"')).toBe(11);
        expect(count(html, 'role="radiogroup"')).toBe(1);
        expect(html).toContain('[контакт:plan]');
        expect(html).not.toContain('[контакт:report]');
        expect(html).toContain('Опишите кратко, что было');
        expect(html).not.toContain('Сервисный сигнал"');
    });

    it('состоялось: тип задачи отмечен сам, отчёт и план спрашивают порознь', async () => {
        const html = render(
            await openForm(EventItemResultType.RESULT, LEARNING),
        );

        expect(html).toContain('Отчёт по событию');
        expect(html).toContain('сдача отчёта');
        expect(html).toContain('уже отмечено');
        expect(count(html, 'aria-pressed="false"')).toBe(10);
        expect(count(html, 'role="radiogroup"')).toBe(2);
        expect(html).toContain('[контакт:report]');
        expect(html).toContain('[контакт:plan]');
    });

    it('план: поля в порядке рисунка, участники — с фамилией', async () => {
        const html = render(await openForm(EventItemResultType.NEW, null));
        const places = [
            'Планирование',
            'Название — что нужно сделать',
            'Тип звонка',
            'Дата и время звонка',
            'Инициатива',
            'Средство',
            '[контакт:plan]',
            'Ответственный',
            'Белова Анна',
            'Руководитель',
            'Отправить',
        ].map(text => html.indexOf(text, html.indexOf('Планирование')));

        expect(places).not.toContain(-1);
        expect(places).toEqual([...places].sort((a, b) => a - b));
    });

    it('не состоялось: переносим срок, остальное не спрашиваем', async () => {
        const html = render(
            await openForm(EventItemResultType.NORESULT, LEARNING),
        );

        expect(html).toContain('Перенос');
        expect(html).toContain('Дата и время звонка');
        expect(html).toContain('Ответственный');
        expect(html).toContain('Руководитель');
        expect(html).not.toContain('Название — что нужно сделать');
        expect(html).not.toContain('Тип звонка');
        expect(html).not.toContain('role="radiogroup"');
        expect(html).not.toContain('[контакт:plan]');
        expect(html).toContain('[контакт:report]');
    });

    it('план выключен — вместо полей пояснение', async () => {
        const store = await openForm(EventItemResultType.RESULT, LEARNING);
        store.dispatch(eventPlanServiceActions.setIsActive());
        const html = render(store);

        expect(html).toContain('Следующее событие не планируется');
        expect(html).not.toContain('Тип звонка');
        expect(html).not.toContain('Ответственный');
        expect(html).toContain('[контакт:report]');
    });

    it('сигнал: комментарий виден вместе с оценкой и чек-листом', async () => {
        const store = await openForm(EventItemResultType.RESULT, SIGNAL);
        await vi.waitFor(() =>
            expect(store.getState().serviceSignal.checklists).not.toBeNull(),
        );
        const html = render(store);

        expect(html).toContain('Текст сигнала');
        expect(html).not.toContain(SIGNAL_TEXT);
        expect(html).toContain('Оценка сигнала');
        expect(html).toContain('Чек-лист 1');
        expect(html).toContain('Выполнено 1 из 2');
        expect(html).toContain('Опишите кратко, что было');

        store.dispatch(serviceSignalActions.setActiveStatus({ status: true }));
        const opened = render(store);
        expect(opened).toContain(SIGNAL_TEXT);
        expect(opened).toContain('Опишите кратко, что было');
        expect(opened).toContain('Планирование');
    });

    it('причина отказа и подписи под полями видны сразу', async () => {
        const store = await openForm(EventItemResultType.NEW, null);
        store.dispatch(
            eventActions.setErrors({
                ...getEmptyErrors(),
                comment: 'Напишите комментарий',
                name: 'Не заполнено обязательное поле',
            }),
        );
        const html = render(store);

        expect(count(html, 'Заполните: комментарий, название')).toBe(2);
        expect(html).toContain('Напишите комментарий');
        expect(html).toContain('Не заполнено обязательное поле');
        expect(count(html, 'aria-invalid="true"')).toBe(2);
    });
});
