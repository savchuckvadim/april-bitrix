'use client';

import { FC } from 'react';
import { useThemeTraits, type ChecklistChoiceView } from '@workspace/theme';
import { ChoiceChips } from '@/modules/shared/ui/ChoiceChips';
import { ChoiceSelect } from '@/modules/shared/ui/ChoiceSelect';
import { joinMultiValue, splitMultiValue } from '../../lib/checklist-values';
import { toggleChecklistMulti } from '../../lib/checklist-multi-toggle';

export interface ChecklistMultiChoiceProps {
    /** Код поля: по нему — особое правило возражений. */
    fieldCode: string;
    title: string;
    options: readonly { code: string; title: string }[];
    /** Значение поля: коды через разделитель (joinMultiValue). */
    value: string;
    /** Обязательный и не заполнен. */
    invalid: boolean;
    onChange: (value: string) => void;
    /**
     * Вид выбора. По умолчанию — из черт текущей схемы
     * (checklistChoiceView); явное значение — для тестов разметки.
     */
    view?: ChecklistChoiceView;
}

/**
 * Множественный справочник чек-листа (причина доработки, возражения):
 * выбранных может быть несколько, «Нет возражений» снимает остальные.
 *
 * Вид — по черте темы: классические схемы — чипы (все варианты видны
 * сразу), новые — выпадающий список (решение владельца 10.12.2026). У
 * обоих один контракт, логика переключения общая (checklist-multi-toggle).
 */
export const ChecklistMultiChoice: FC<ChecklistMultiChoiceProps> = ({
    fieldCode,
    title,
    options,
    value,
    invalid,
    onChange,
    view,
}) => {
    const { checklistChoiceView } = useThemeTraits();
    const selected = splitMultiValue(value);
    const Control =
        (view ?? checklistChoiceView) === 'select' ? ChoiceSelect : ChoiceChips;

    return (
        <Control
            ariaLabel={title}
            invalid={invalid}
            options={options.map(option => ({
                code: option.code,
                name: option.title,
            }))}
            selected={selected}
            onToggle={code =>
                onChange(
                    joinMultiValue(toggleChecklistMulti(fieldCode, selected, code)),
                )
            }
        />
    );
};
