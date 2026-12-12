'use client';

import { MultiCombobox, SelectField } from '@workspace/april-ui';
import { DATA_IMPORT_TEXT } from '@/modules/entities/data-import';
import {
    overrideCount,
    type DataImportEmployees,
    type WriteFormResult,
} from '@/modules/feature/data-import';
import { MATCHED_ACTION_OPTIONS, NEW_ACTION_OPTIONS } from '../../lib/action-options';

interface WriteFormProps {
    writeForm: WriteFormResult;
    employees: DataImportEmployees;
    disabled: boolean;
}

const T = DATA_IMPORT_TEXT.write;

/**
 * Выбор перед записью: что делать с новыми и совпавшими компаниями (точечно —
 * в списке совпадений) и кто ответственный за новые. Сотрудники — из структуры
 * отделов продаж, тем же выбором с поиском, что в фильтрах отчёта.
 */
export const WriteForm = ({ writeForm, employees, disabled }: WriteFormProps) => {
    const { form } = writeForm;
    const overrides = overrideCount(form);
    return (
        <div className="grid gap-3 md:grid-cols-3">
            <SelectField
                id="data-import-new"
                label={T.newCompanies}
                options={NEW_ACTION_OPTIONS}
                value={form.newCompanies}
                onChange={writeForm.setNewCompanies}
                disabled={disabled}
            />
            <div className="space-y-1">
                <SelectField
                    id="data-import-matched"
                    label={T.matchedCompanies}
                    options={MATCHED_ACTION_OPTIONS}
                    value={form.matchedCompanies}
                    onChange={writeForm.setMatchedCompanies}
                    disabled={disabled}
                />
                {overrides > 0 && <p className="text-xs text-muted-foreground">{T.overridesNote(overrides)}</p>}
            </div>
            <div className="space-y-1">
                <span className="text-sm font-medium">{T.responsibles}</span>
                <MultiCombobox
                    options={employees.options}
                    value={form.responsibleIds}
                    onChange={writeForm.setResponsibles}
                    ariaLabel={T.responsibles}
                    allLabel={T.responsiblesPlaceholder}
                    manyLabel={T.responsiblesMany}
                    searchPlaceholder="Поиск сотрудника…"
                    disabled={disabled}
                    className="h-9 w-full"
                />
                <p className="text-xs text-muted-foreground">{T.responsiblesHint}</p>
            </div>
        </div>
    );
};
