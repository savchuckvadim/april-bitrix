'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { EVENT_TAG_LIMITS, EVENT_TAGS_TEXT } from '../../../../consts/event-tags.const';
import {
    type EventTagRow,
    emptyEventTagRow,
    eventTagRowError,
    moveEventTagRow,
    parseEventTagRows,
    serializeEventTagRows,
} from '../../../../lib/event-tags';
import { appendRowKey, removeRowKey, syncRowKeys } from '../../../../lib/row-keys';
import type { PortalAppSettingValue } from '../../../../model';
import { EventTagRowEditor } from './EventTagRowEditor';

interface EventTagsFormProps {
    portalId: number;
    /** Действующее значение (черновик либо сохранённое). */
    value: PortalAppSettingValue;
    /** Коды сохранённых признаков — их код только для чтения. */
    savedCodes: ReadonlySet<string>;
    onChange: (value: PortalAppSettingValue) => void;
}

/**
 * Форма каталога признаков: строки выводятся из значения при каждом
 * показе, правка строки сразу пишется обратно JSON'ом — вкладка «JSON»
 * видит то же самое. Значение, которое не разбирается, форма не трогает.
 */
export const EventTagsForm = ({ portalId, value, savedCodes, onChange }: EventTagsFormProps) => {
    const rows = parseEventTagRows(value);
    const [keys, setKeys] = useState<string[]>([]);
    // Число строк поменялось снаружи (вкладка «JSON») — ключи заново.
    const count = rows?.length ?? 0;
    if (keys.length !== count) setKeys(syncRowKeys(keys, count));

    if (rows === null) {
        return <p className="text-sm text-amber-600">{EVENT_TAGS_TEXT.invalidJson}</p>;
    }

    const update = (next: EventTagRow[], nextKeys: string[] = keys) => {
        setKeys(nextKeys);
        onChange(serializeEventTagRows(next));
    };
    const errors = rows.map((_, index) => eventTagRowError(rows, index));
    const hasErrors = errors.some(Boolean);
    const atLimit = rows.length >= EVENT_TAG_LIMITS.entries;

    return (
        <div className="space-y-2">
            {rows.length === 0 && (
                <p className="text-sm text-muted-foreground">{EVENT_TAGS_TEXT.empty}</p>
            )}
            {rows.map((row, index) => (
                <EventTagRowEditor
                    // Ключ строки едет вместе с ней (не позиция и не код: код
                    // меняется при вводе).
                    key={keys[index] ?? index}
                    row={row}
                    index={index}
                    count={rows.length}
                    error={errors[index] ?? null}
                    // Заперт только первый носитель сохранённого кода: у
                    // повтора ниже код должен оставаться правимым.
                    codeLocked={
                        savedCodes.has(row.code) &&
                        rows.findIndex(item => item.code === row.code) === index
                    }
                    portalId={portalId}
                    onChange={next => update(rows.map((item, at) => (at === index ? next : item)))}
                    onMove={delta =>
                        update(
                            moveEventTagRow(rows, index, delta),
                            moveEventTagRow(keys, index, delta),
                        )
                    }
                    onRemove={() =>
                        update(
                            rows.filter((_, at) => at !== index),
                            removeRowKey(keys, index),
                        )
                    }
                />
            ))}
            <div className="flex flex-wrap items-center gap-3">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={atLimit}
                    onClick={() => update([...rows, emptyEventTagRow()], appendRowKey(keys))}
                >
                    <Plus aria-hidden className="size-4" />
                    {EVENT_TAGS_TEXT.add}
                </Button>
                {atLimit && (
                    <span className="text-xs text-muted-foreground">{EVENT_TAGS_TEXT.limitReached}</span>
                )}
                {hasErrors && (
                    <span className="text-xs text-destructive">{EVENT_TAGS_TEXT.rowsWithErrors}</span>
                )}
            </div>
        </div>
    );
};
