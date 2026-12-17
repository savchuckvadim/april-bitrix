'use client';

import { ListChecks } from 'lucide-react';
import { IconAction, MicroSegmented, MultiCombobox } from '@workspace/april-ui';
import {
    allNormEmployeesSelected,
    normRecipientsOptions,
    parseNormRecipients,
    withAllNormEmployees,
    type PlanNormEmployeeOption,
} from '../../lib/plan-norm-recipients.util';
import {
    PLAN_NORM_RECIPIENTS,
    type PlanNormRecipients,
} from '../../lib/plans-by-day.consts';
import { PLANS_BY_DAY_TEXT } from '../../lib/plans-by-day.texts';

const T = PLANS_BY_DAY_TEXT.add;

const RECIPIENT_OPTIONS = normRecipientsOptions();

interface PlanNormRecipientsPickerProps {
    /** Можно задать норму «для всех»: нет — только выбор сотрудников. */
    allowCommon: boolean;
    recipients: PlanNormRecipients;
    /** Выбранные — Bitrix id строками. */
    selected: readonly string[];
    /** Сотрудники периметра. */
    options: readonly PlanNormEmployeeOption[];
    onRecipients: (recipients: PlanNormRecipients) => void;
    onSelected: (userIds: string[]) => void;
}

/**
 * «Кому» новой нормы: «Все сотрудники» или «Выбрать сотрудников» (первое —
 * только тому, кто вправе задавать норму для всех). Выбор — список с
 * поиском по имени, отмечать можно нескольких за одно открытие; рядом —
 * «выбрать всех из списка». Выбранные с кнопкой «убрать» — под строкой
 * формы (PlanNormSelectedEmployees).
 */
export const PlanNormRecipientsPicker = ({
    allowCommon,
    recipients,
    selected,
    options,
    onRecipients,
    onSelected,
}: PlanNormRecipientsPickerProps) => (
    <>
        {allowCommon && (
            <MicroSegmented
                options={RECIPIENT_OPTIONS}
                value={recipients}
                onChange={value => {
                    const next = parseNormRecipients(value);
                    if (next) onRecipients(next);
                }}
                ariaLabel={T.employee}
            />
        )}
        {recipients === PLAN_NORM_RECIPIENTS.selected && (
            <>
                <MultiCombobox
                    options={options}
                    value={selected}
                    onChange={onSelected}
                    ariaLabel={T.pickEmployees}
                    allLabel={T.noneSelected}
                    manyLabel={T.manySelected}
                    searchPlaceholder={T.searchEmployee}
                    emptyText={T.noEmployeeFound}
                    disabled={options.length === 0}
                    className="max-w-56"
                />
                {!allNormEmployeesSelected(selected, options) && (
                    <IconAction
                        icon={ListChecks}
                        label={T.selectAll}
                        variant="outline"
                        size="sm"
                        onClick={() =>
                            onSelected(withAllNormEmployees(selected, options))
                        }
                    />
                )}
            </>
        )}
    </>
);
