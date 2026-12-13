'use client';

import { useState } from 'react';
import { BlurCommitInput, FieldCombobox } from '@workspace/april-ui/fields';
import { Button } from '@workspace/ui/components/button';
import { usePortal } from '@/modules/entities/portal/hooks';
import { useQuestionnaireFields } from '@/modules/entities/portal/questionnaires';
import {
    EVENT_TAG_PREFILL_ENTITY,
    EVENT_TAGS_TEXT,
} from '../../../../consts/event-tags.const';
import {
    type EventTagPrefillRow,
    parseTruthyText,
    prefillFieldOptions,
} from '../../../../lib/event-tags';

interface EventTagPrefillFieldProps {
    portalId: number;
    value: EventTagPrefillRow | null;
    onChange: (prefill: EventTagPrefillRow | null) => void;
}

/**
 * Предзаполнение признака по полю компании (необязательно): выбор поля из
 * живых полей портала и значения «да» текстом через запятую.
 *
 * Поля компании — поход в Битрикс портала, поэтому читаются только после
 * действия владельца (как в выборе полей настроек), без элементов списков
 * и без повтора.
 */
export const EventTagPrefillField = ({ portalId, value, onChange }: EventTagPrefillFieldProps) => {
    const [requested, setRequested] = useState(false);
    const portal = usePortal(portalId);
    const fields = useQuestionnaireFields(
        portalId,
        { entity: EVENT_TAG_PREFILL_ENTITY, withItems: false },
        portal.data?.domain,
        { enabled: requested, retry: false },
    );

    if (!value && !requested) {
        return (
            <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => setRequested(true)}
            >
                + {EVENT_TAGS_TEXT.prefillAdd}
            </Button>
        );
    }

    const options = prefillFieldOptions(fields.data?.fields ?? [], value?.field ?? null);

    return (
        <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium">{EVENT_TAGS_TEXT.prefillLabel}</span>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs text-muted-foreground"
                    onClick={() => {
                        setRequested(false);
                        onChange(null);
                    }}
                >
                    {EVENT_TAGS_TEXT.prefillRemove}
                </Button>
            </div>
            <div className="grid gap-2 md:grid-cols-2">
                {/* Клик по выбору — сигнал прочитать поля портала. */}
                <div onPointerDownCapture={() => setRequested(true)}>
                    <FieldCombobox
                        options={options}
                        value={value?.field ?? ''}
                        onChange={field => onChange({ field, truthy: value?.truthy ?? [] })}
                        placeholder={EVENT_TAGS_TEXT.prefillFieldPlaceholder}
                        searchPlaceholder={EVENT_TAGS_TEXT.prefillSearch}
                        emptyText={
                            fields.isLoading || portal.isLoading
                                ? EVENT_TAGS_TEXT.prefillLoading
                                : EVENT_TAGS_TEXT.prefillNothing
                        }
                    />
                </div>
                <BlurCommitInput
                    value={(value?.truthy ?? []).join(', ')}
                    disabled={!value?.field}
                    placeholder={EVENT_TAGS_TEXT.truthyPlaceholder}
                    onCommit={text =>
                        value?.field && onChange({ field: value.field, truthy: parseTruthyText(text) })
                    }
                />
            </div>
            {(fields.isError || fields.data?.degraded) && (
                <p className="text-xs text-amber-600">
                    {fields.data?.error ?? EVENT_TAGS_TEXT.prefillFailed}{' '}
                    <button
                        type="button"
                        className="underline"
                        onClick={() => void fields.refetch()}
                    >
                        {EVENT_TAGS_TEXT.prefillRetry}
                    </button>
                </p>
            )}
        </div>
    );
};
