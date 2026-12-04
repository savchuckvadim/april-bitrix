'use client';

import { FC } from 'react';
import { Button } from '@workspace/ui/components/button';
import { cn } from '@workspace/ui/lib/utils';
import type { PreflightItemKind } from '@/modules/processes/event/lib/send-preflight';
import type {
    PreflightColumns,
    PreflightSectionView,
} from '@/modules/processes/event/lib/send-preflight-sections';
import {
    PREFLIGHT_COLUMNS_CLASS,
    PREFLIGHT_GRID_CLASS,
    PREFLIGHT_SCROLL_CLASS,
} from './preflight-dialog-style';
import { PreflightSectionColumn } from './PreflightSectionColumn';

interface PreflightDialogBodyProps {
    /** Непустые разделы по порядку (`groupPreflightItems`). */
    sections: readonly PreflightSectionView[];
    /** Колонок рядом (`preflightDialogLayout`). */
    columns: PreflightColumns;
    doneKinds: ReadonlySet<PreflightItemKind>;
    isReady: boolean;
    inProgress: boolean;
    onClose: () => void;
    onSend: () => void;
}

/**
 * Середина и низ окна «Осталось заполнить» (04.12.2026, владелец: «в
 * ширину, как договаривались» — «обязательные поля планирования |
 * чек-лист, незаполненные поля | продолжение»).
 *
 * Разделы — колонками рядом, слева направо по порядку; прокручивается вся
 * область колонок одной прокруткой. Окно уже колонок (узкий фрейм) —
 * разделы встают друг под другом.
 *
 * Кнопки — внизу во всю ширину окна, вне прокрутки: «продолжение» под
 * всеми колонками, а не в одной из них.
 */
export const PreflightDialogBody: FC<PreflightDialogBodyProps> = ({
    sections,
    columns,
    doneKinds,
    isReady,
    inProgress,
    onClose,
    onSend,
}) => (
    <>
        <div className={PREFLIGHT_SCROLL_CLASS}>
            <div
                className={cn(
                    PREFLIGHT_GRID_CLASS,
                    PREFLIGHT_COLUMNS_CLASS[columns],
                )}
            >
                {sections.map(section => (
                    <PreflightSectionColumn
                        key={section.id}
                        section={section}
                        doneKinds={doneKinds}
                    />
                ))}
            </div>
        </div>

        <div data-preflight-actions className="flex shrink-0 flex-wrap gap-2">
            <Button
                variant="outline"
                className="flex-1"
                onClick={onClose}
                disabled={inProgress}
            >
                Вернуться к форме
            </Button>
            <Button
                className="flex-1 bg-action text-action-foreground hover:bg-action/90"
                disabled={inProgress || !isReady}
                onClick={onSend}
            >
                {inProgress ? 'Отправка…' : 'Отправить'}
            </Button>
        </div>
    </>
);
