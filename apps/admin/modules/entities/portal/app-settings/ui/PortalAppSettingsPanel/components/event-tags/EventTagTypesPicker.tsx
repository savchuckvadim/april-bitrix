'use client';

import { Checkbox } from '@workspace/ui/components/checkbox';
import {
    EVENT_TAG_EVENT_TYPES,
    EVENT_TAGS_TEXT,
} from '../../../../consts/event-tags.const';

interface EventTagTypesPickerProps {
    /** Отмеченные коды типов; пусто — для всех событий. */
    value: readonly string[];
    onChange: (types: string[]) => void;
}

/**
 * Для каких событий отчёта признак: галочки типов. Коды не из справочника
 * (поставил прежний релиз) сохраняются как есть — снять их отметкой
 * соседнего типа было бы молчаливой правкой чужого выбора.
 */
export const EventTagTypesPicker = ({ value, onChange }: EventTagTypesPickerProps) => {
    const picked = new Set(value);
    const toggle = (code: string, isPicked: boolean) => {
        const rest = value.filter(item => item !== code);
        onChange(isPicked ? [...rest, code] : rest);
    };

    return (
        <div className="space-y-1">
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                {EVENT_TAG_EVENT_TYPES.map(type => (
                    <label key={type.code} className="flex items-center gap-1.5 text-sm">
                        <Checkbox
                            checked={picked.has(type.code)}
                            onCheckedChange={checked => toggle(type.code, checked === true)}
                        />
                        {type.name}
                    </label>
                ))}
            </div>
            {value.length === 0 && (
                <p className="text-xs text-muted-foreground">{EVENT_TAGS_TEXT.typesHint}</p>
            )}
        </div>
    );
};
