'use client';

import { Label } from '@workspace/ui/components/label';
import { RadioGroup, RadioGroupItem } from '@workspace/ui/components/radio-group';
import { SUPPLY_REPORT_FORMAT_TITLE } from '@/modules/entities/supply-report-document';
import { useSupplyReportFormat } from '../hooks/use-supply-report-format';

/**
 * Формат отчёта о поставке в итоге справа над кнопкой: Word (документ и PDF из
 * него) или сразу PDF. Выбор запоминается в браузере менеджера и в слепок сделки
 * не попадает.
 */
export const SupplyReportFormatSelect = () => {
    const select = useSupplyReportFormat();

    return (
        <div className="flex flex-col gap-1">
            <Label id="supply-report-format-label">{SUPPLY_REPORT_FORMAT_TITLE}</Label>
            <RadioGroup
                aria-labelledby="supply-report-format-label"
                value={select.format}
                disabled={select.isDisabled}
                onValueChange={select.setFormat}
                className="flex gap-4"
            >
                {select.options.map(option => (
                    <label key={option.value} className="flex items-center gap-2 text-sm">
                        <RadioGroupItem value={option.value} />
                        {option.label}
                    </label>
                ))}
            </RadioGroup>
            <p className="text-xs text-muted-foreground">{select.note}</p>
        </div>
    );
};
