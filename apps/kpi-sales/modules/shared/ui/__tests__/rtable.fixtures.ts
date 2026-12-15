import type {
    RTableAnnotation,
    RTableProps,
    RTableRow,
} from '@workspace/april-ui';

/*
 * Данные таблицы показателей для тестов RTable (@workspace/april-ui): у пакета
 * своего прогона тестов нет, таблицу проверяют здесь — kpi-sales её главный
 * потребитель и рисует её через тот же vitest.
 */

const row = (
    id: number,
    name: string,
    values: readonly number[],
): RTableRow => ({
    id,
    name,
    actions: [
        { name: 'План: Звонок', value: values[0] ?? 0, code: 'plan:call_plan' },
        {
            name: 'Звонок запланирован',
            value: values[1] ?? 0,
            code: 'call_plan',
        },
        { name: 'Звонок совершен', value: values[2] ?? 0, code: 'call_done' },
        {
            name: 'Презентация проведена',
            value: values[3] ?? 0,
            code: 'presentation_done',
        },
    ],
});

/** Две строки сотрудников и строка «Итого» со своим классом. */
export const RTABLE_ROWS: RTableRow[] = [
    row(7, 'Иванова Анна', [10, 12, 9, 3]),
    row(8, 'Петров Олег', [5, 4, 6, 1]),
    { ...row(0, 'Итого', [15, 16, 15, 4]), className: 'bg-muted/50' },
];

const annotation = (text: string, tooltip?: string): RTableAnnotation => ({
    text,
    ...(tooltip ? { tooltip } : {}),
});

/** Минимальные пропсы: как у потребителей без аннотаций и подсказок. */
export const RTABLE_MINIMAL_PROPS: RTableProps = {
    code: 'report',
    firstCellName: 'Менеджер',
    data: RTABLE_ROWS,
};

/** Пропсы со всеми прежними возможностями: ссылки, аннотации, подсказки, клик по шапке. */
export const RTABLE_FULL_PROPS: RTableProps = {
    ...RTABLE_MINIMAL_PROPS,
    withLink: true,
    annotations: new Map([['7:call_done', annotation('75%', '9 из 12')]]),
    planAnnotations: new Map([['7:call_plan', annotation('⌖ 12 · 100%')]]),
    columnHints: new Map([['call_done', 'Совершённые звонки']]),
    onColumnClick: () => undefined,
};

/** Много строк сотрудников — для проверки прокрутки длинной таблицы. */
export const rtableManyRows = (count: number): RTableRow[] =>
    Array.from({ length: count }, (_, index) =>
        row(100 + index, `Сотрудник ${index + 1}`, [1, 2, 3, 4]),
    );
