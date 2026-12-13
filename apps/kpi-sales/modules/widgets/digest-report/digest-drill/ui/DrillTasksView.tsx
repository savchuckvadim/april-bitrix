'use client';

import { AlertTriangle, RefreshCw } from 'lucide-react';
import { ChoiceChips } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import {
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import type { DigestEmployee, DigestTaskMetricCode } from '@/modules/entities/digest';
import { Preloader } from '@/modules/shared';
import { useDrillTasks } from '../hooks/use-drill-tasks';
import { DrillPager } from './DrillPager';
import { DrillTaskRow } from './DrillTaskRow';

interface DrillTasksViewProps {
    employee: DigestEmployee;
    code: DigestTaskMetricCode;
    query: string;
}

/** Задачи за числом: разбивка колонки переключателями, таблица по 50 строк. */
export const DrillTasksView = ({ employee, code, query }: DrillTasksViewProps) => {
    const list = useDrillTasks(employee, code, query);
    return (
        <div className="space-y-2">
            <ChoiceChips
                ariaLabel="Часть колонки"
                options={list.partChips}
                value={list.part}
                onChange={list.changePart}
            />
            {list.morningUnknown && (
                <p className="text-xs text-muted-foreground">
                    Рабочий день ещё не начался — список «С утра» появится после его начала.
                </p>
            )}
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {list.loading && <Preloader />}
                {list.countText && <span>{list.countText}</span>}
            </div>
            {list.truncated && (
                <p className="flex items-center gap-1 text-xs text-warning">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    История задач прочитана не полностью — список может быть неполным.
                </p>
            )}
            {list.capped && (
                <p className="text-xs text-warning">
                    Задач слишком много — загружена только часть списка.
                </p>
            )}
            {list.error && (
                <div className="flex flex-wrap items-center gap-2 text-sm text-destructive">
                    <span>{list.error}</span>
                    <Button
                        variant="outline"
                        size="sm"
                        className="h-7 gap-1 text-xs"
                        onClick={list.retry}
                    >
                        <RefreshCw className="h-3 w-3" />
                        Повторить
                    </Button>
                </div>
            )}
            {!list.error && list.isEmpty ? (
                <p className="py-3 text-sm text-muted-foreground">{list.emptyText}</p>
            ) : (
                list.items.length > 0 && (
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="text-xs">
                                    <TableHead>Задача</TableHead>
                                    <TableHead>Срок сейчас</TableHead>
                                    <TableHead>Срок в начале дня</TableHead>
                                    <TableHead>Создана</TableHead>
                                    <TableHead>Закрыта</TableHead>
                                    <TableHead>Клиент</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {list.items.map(item => (
                                    <DrillTaskRow key={item.key} item={item} domain={list.domain} />
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )
            )}
            <DrillPager page={list.page} pageCount={list.pageCount} onPage={list.setPage} />
        </div>
    );
};
