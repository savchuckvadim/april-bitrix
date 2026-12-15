import type { RTableAction, RTableLayoutProps, RTableRow } from '@workspace/april-ui';

/**
 * Дополнение строк таблицы показателей колонками (например, колонками
 * планов). Сущности получают его параметром и о фичах не знают; входные
 * строки не изменяются.
 */
export type TableRowsDecorator = (rows: readonly RTableRow[]) => RTableRow[];

/**
 * Дополнение колонок итоговой таблицы (например, итогом плана) по
 * сотрудникам её строк.
 */
export type TableTotalsDecorator = (
    columns: readonly RTableAction[],
    userIds: readonly number[],
) => RTableAction[];

/** Вид таблицы показателей: строки (с заливкой колонок) и пропсы вида RTable. */
export interface TableView {
    rows: RTableRow[];
    layout: RTableLayoutProps;
}

/**
 * Вид таблицы показателей по личным настройкам сотрудника: закрепления,
 * группы колонок, компактная шапка, заливка колонок. Применяется последним
 * шагом — после своих названий и колонок планов. Сущности получают его
 * параметром и о фичах не знают; нет — таблица как раньше.
 */
export type TableViewDecorator = (rows: readonly RTableRow[]) => TableView;
