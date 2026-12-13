'use client';

import { Sparkles, X } from 'lucide-react';
import { IconAction } from '@workspace/april-ui/actions';
import { ToneBadge } from '@workspace/april-ui/badges';
import { FieldCombobox } from '@workspace/april-ui/fields';
import { Button } from '@workspace/ui/components/button';
import type { OnecMappingCellView } from '../../../model';

export interface OnecMappingCellEditorProps {
    cell: OnecMappingCellView;
    loading: boolean;
    disabled: boolean;
    onPick: (value: string) => void;
    onAccept: () => void;
    onClear: () => void;
}

/**
 * Ячейка соответствия: выбор элемента с поиском, снять, источник значения
 * и подсказка автоподбора, которая принимается одним кликом.
 */
export function OnecMappingCellEditor({
    cell,
    loading,
    disabled,
    onPick,
    onAccept,
    onClear,
}: OnecMappingCellEditorProps) {
    return (
        <div className="flex min-w-60 flex-col gap-1.5">
            <div className="flex items-center gap-1">
                <FieldCombobox
                    className="min-w-0 flex-1"
                    options={cell.options}
                    value={cell.value}
                    onChange={onPick}
                    placeholder={loading ? 'Загружаем справочник…' : 'Не выбрано'}
                    searchPlaceholder="Имя или код…"
                    emptyText="Ничего не найдено"
                    disabled={disabled || loading}
                />
                {cell.effective && (
                    <IconAction
                        icon={X}
                        label="Снять соответствие"
                        hint="Ячейка станет пустой после сохранения"
                        disabled={disabled}
                        onClick={onClear}
                    />
                )}
            </div>
            {(cell.badges.length > 0 || cell.suggestion) && (
                <div className="flex flex-wrap items-center gap-1">
                    {cell.badges.map(badge => (
                        <ToneBadge
                            key={badge.key}
                            tone={badge.tone}
                            variant="soft"
                            size="sm"
                            title={badge.title}
                        >
                            {badge.label}
                        </ToneBadge>
                    ))}
                    {cell.suggestion && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-6 max-w-full gap-1 px-1.5 text-xs"
                            title="Принять подсказку автоподбора"
                            disabled={disabled}
                            onClick={onAccept}
                        >
                            <Sparkles className="size-3 shrink-0" />
                            <span className="truncate">Подсказка: {cell.suggestionLabel}</span>
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
