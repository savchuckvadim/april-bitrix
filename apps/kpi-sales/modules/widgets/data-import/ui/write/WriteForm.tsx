'use client';

import { Info } from 'lucide-react';
import { HintTooltip, SelectField } from '@workspace/april-ui';
import { DATA_IMPORT_TEXT } from '@/modules/entities/data-import';
import {
    overrideCount,
    type DataImportEmployees,
    type WriteFormResult,
} from '@/modules/feature/data-import';
import { MATCHED_ACTION_OPTIONS, NEW_ACTION_OPTIONS } from '../../lib/action-options';
import { ResponsiblePicker } from './ResponsiblePicker';

interface WriteFormProps {
    writeForm: WriteFormResult;
    employees: DataImportEmployees;
    /** Bitrix-id того, кто открыл страницу, — для «Выбрать себя». */
    selfId: string;
    disabled: boolean;
}

const T = DATA_IMPORT_TEXT.write;

/** Значок «?» с подсказкой рядом с полем. */
const FieldHint = ({ lines }: { lines: readonly string[] }) => (
    <HintTooltip lines={[...lines]}>
        <span tabIndex={0} className="mb-2.5 inline-flex cursor-help text-muted-foreground">
            <Info className="size-3.5" />
        </span>
    </HintTooltip>
);

/**
 * Выбор перед записью: что делать с новыми и совпавшими компаниями (точечно —
 * в списке совпадений; пояснения — в подсказках) и кто ответственный за
 * новые — из всех активных сотрудников портала.
 */
export const WriteForm = ({ writeForm, employees, selfId, disabled }: WriteFormProps) => {
    const { form } = writeForm;
    const overrides = overrideCount(form);
    return (
        <div className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
                <div className="flex items-end gap-1">
                    <SelectField
                        id="data-import-new"
                        label={T.newCompanies}
                        options={NEW_ACTION_OPTIONS}
                        value={form.newCompanies}
                        onChange={writeForm.setNewCompanies}
                        disabled={disabled}
                        className="min-w-0 flex-1"
                    />
                    <FieldHint lines={[T.newCompaniesHint]} />
                </div>
                <div className="space-y-1">
                    <div className="flex items-end gap-1">
                        <SelectField
                            id="data-import-matched"
                            label={T.matchedCompanies}
                            options={MATCHED_ACTION_OPTIONS}
                            value={form.matchedCompanies}
                            onChange={writeForm.setMatchedCompanies}
                            disabled={disabled}
                            className="min-w-0 flex-1"
                        />
                        <FieldHint lines={DATA_IMPORT_TEXT.duplicates.decisionHint} />
                    </div>
                    {overrides > 0 && <p className="text-xs text-muted-foreground">{T.overridesNote(overrides)}</p>}
                </div>
            </div>
            <div className="space-y-1">
                <span className="text-sm font-medium">{T.responsibles}</span>
                <p className="text-xs text-muted-foreground">{T.responsiblesHint}</p>
                <ResponsiblePicker
                    employees={employees}
                    value={form.responsibleIds}
                    onChange={writeForm.setResponsibles}
                    selfId={selfId}
                    disabled={disabled}
                />
            </div>
        </div>
    );
};
