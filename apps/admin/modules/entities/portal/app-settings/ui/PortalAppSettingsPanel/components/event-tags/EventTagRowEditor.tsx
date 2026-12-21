'use client';

import { ArrowDown, ArrowUp, Lock, Trash2 } from 'lucide-react';
import { IconAction } from '@workspace/april-ui/actions';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';
import { EVENT_TAGS_TEXT } from '../../../../consts/event-tags.const';
import { type EventTagRow, withEventTagTitle } from '../../../../lib/event-tags';
import { EventTagPrefillField } from './EventTagPrefillField';
import { EventTagTypesPicker } from './EventTagTypesPicker';
import { EventTagSaleSourceToggle } from './EventTagSaleSourceToggle';

interface EventTagRowEditorProps {
    row: EventTagRow;
    index: number;
    count: number;
    /** Ошибка строки словами; null — строка годна. */
    error: string | null;
    /** Признак уже сохранён — код только для чтения. */
    codeLocked: boolean;
    portalId: number;
    onChange: (row: EventTagRow) => void;
    onMove: (delta: number) => void;
    onRemove: () => void;
}

/**
 * Один признак каталога: название, код (у нового — из названия латиницей,
 * у сохранённого — только для чтения), типы событий и предзаполнение по
 * полю компании; справа — порядок и удаление.
 */
export const EventTagRowEditor = ({
    row,
    index,
    count,
    error,
    codeLocked,
    portalId,
    onChange,
    onMove,
    onRemove,
}: EventTagRowEditorProps) => (
    <div
        className={
            error
                ? 'space-y-2 rounded-md border border-destructive/50 p-3'
                : 'space-y-2 rounded-md border p-3'
        }
    >
        <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-48 flex-1 space-y-1">
                <Label className="text-xs">{EVENT_TAGS_TEXT.titleLabel}</Label>
                <Input
                    value={row.title}
                    placeholder={EVENT_TAGS_TEXT.titlePlaceholder}
                    onChange={event => onChange(withEventTagTitle(row, event.target.value, codeLocked))}
                />
            </div>
            <div className="w-56 space-y-1">
                <Label className="flex items-center gap-1 text-xs">
                    {EVENT_TAGS_TEXT.codeLabel}
                    {codeLocked && <Lock aria-hidden className="size-3 text-muted-foreground" />}
                </Label>
                <Input
                    className="font-mono text-xs md:text-xs"
                    value={row.code}
                    readOnly={codeLocked}
                    title={codeLocked ? EVENT_TAGS_TEXT.codeLockedHint : EVENT_TAGS_TEXT.codeNewHint}
                    onChange={event => onChange({ ...row, code: event.target.value.trim() })}
                />
            </div>
            <div className="flex items-center gap-0.5 pb-1">
                <IconAction
                    icon={ArrowUp}
                    label={EVENT_TAGS_TEXT.moveUp}
                    disabled={index === 0}
                    onClick={() => onMove(-1)}
                />
                <IconAction
                    icon={ArrowDown}
                    label={EVENT_TAGS_TEXT.moveDown}
                    disabled={index === count - 1}
                    onClick={() => onMove(1)}
                />
                <IconAction icon={Trash2} label={EVENT_TAGS_TEXT.remove} onClick={onRemove} />
            </div>
        </div>
        {codeLocked && (
            <p className="text-xs text-muted-foreground">{EVENT_TAGS_TEXT.codeLockedHint}</p>
        )}

        <div className="space-y-1">
            <Label className="text-xs">{EVENT_TAGS_TEXT.typesLabel}</Label>
            <EventTagTypesPicker
                value={row.types}
                onChange={types => onChange({ ...row, types })}
            />
        </div>

        {/* Источник продажи (21.12.2026): тип «sale» — не событие, а
            отметка; правится отдельно от галочек событий. */}
        <EventTagSaleSourceToggle row={row} onChange={onChange} />

        <EventTagPrefillField
            portalId={portalId}
            value={row.prefill}
            onChange={prefill => onChange({ ...row, prefill })}
        />

        {error && (
            <p role="alert" className="text-xs text-destructive">
                {error}
            </p>
        )}
    </div>
);
