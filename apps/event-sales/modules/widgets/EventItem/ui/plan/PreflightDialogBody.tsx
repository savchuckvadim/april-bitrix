'use client';

import { FC } from 'react';
import { Button } from '@workspace/ui/components/button';
import { cn } from '@workspace/ui/lib/utils';
import type {
    PreflightItemKind,
    PreflightSection,
} from '@/modules/processes/event/lib/send-preflight';
import type {
    PreflightColumns,
    PreflightSectionView,
} from '@/modules/processes/event/lib/send-preflight-sections';
import {
    PREFLIGHT_COLUMNS_CLASS,
    PREFLIGHT_GRID_CLASS,
    PREFLIGHT_SCROLL_CLASS,
    PREFLIGHT_WIDE_SPAN_CLASS,
} from './preflight-dialog-style';
import { PreflightSectionColumn } from './PreflightSectionColumn';

interface PreflightDialogBodyProps {
    /** Непустые разделы по порядку (`groupPreflightItems`). */
    sections: readonly PreflightSectionView[];
    /** Колонок рядом (`preflightDialogLayout`). */
    columns: PreflightColumns;
    /** Раздел на две колонки сетки (`preflightDialogLayout`); null — нет. */
    wideSection?: PreflightSection | null;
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
 * разделы встают друг под другом. Раздел с отчётом о презентации — на две
 * колонки (08.12.2026: иначе его поля шли одной «колбасой»).
 *
 * Кнопки — внизу во всю ширину окна, вне прокрутки: «продолжение» под
 * всеми колонками, а не в одной из них. Пока что-то не заполнено, над
 * кнопками — что именно: неактивная «Отправить» без причины выглядела
 * сломанной (08.12.2026, не выбран тип звонка).
 */
export const PreflightDialogBody: FC<PreflightDialogBodyProps> = ({
    sections,
    columns,
    wideSection = null,
    doneKinds,
    isReady,
    inProgress,
    onClose,
    onSend,
}) => {
    const missing = sections
        .flatMap(section => section.items)
        .filter(item => !doneKinds.has(item.kind))
        .map(item => item.label);

    return (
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
                            className={
                                section.id === wideSection
                                    ? PREFLIGHT_WIDE_SPAN_CLASS[columns]
                                    : undefined
                            }
                        />
                    ))}
                </div>
            </div>

            {!isReady && missing.length > 0 && (
                <p
                    data-preflight-missing
                    className="shrink-0 text-sm text-destructive"
                >
                    Чтобы отправить, заполните: {missing.join(', ')}
                </p>
            )}

            <div
                data-preflight-actions
                className="flex shrink-0 flex-wrap gap-2"
            >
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
};
