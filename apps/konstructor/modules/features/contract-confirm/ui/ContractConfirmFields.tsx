'use client';

import type { ContractConfirmController } from '../hooks/use-contract-confirm';
import type { ContractConfirmFieldsView } from '../lib/contract-confirm-view.util';
import { ContractConfirmField } from './ContractConfirmField';

export interface ContractConfirmFieldsProps {
    fields: ContractConfirmFieldsView;
    confirm: ContractConfirmController;
}

/**
 * Поля срока в окне подтверждения: даты договора и, когда форма договора его
 * отдаёт, «Срок, мес.». Правка пересчитывает срок и сумму сразу. Даты берутся
 * первыми, срок из формы работает, пока дат нет.
 */
export const ContractConfirmFields = ({ fields, confirm }: ContractConfirmFieldsProps) => (
    <div className="grid gap-3 sm:grid-cols-2">
        <ContractConfirmField
            id="contract-confirm-start"
            label="Действие договора с"
            type="date"
            value={fields.start}
            saving={confirm.savingDate('start')}
            onChange={value => confirm.setDate('start', value)}
            onBlur={() => confirm.saveDate('start')}
        />
        <ContractConfirmField
            id="contract-confirm-end"
            label="Действие договора по"
            type="date"
            value={fields.end}
            saving={confirm.savingDate('end')}
            onChange={value => confirm.setDate('end', value)}
            onBlur={() => confirm.saveDate('end')}
        />
        {fields.months !== null ? (
            <ContractConfirmField
                id="contract-confirm-months"
                label="Срок, мес."
                type="number"
                value={fields.months}
                hint="Берётся, когда даты договора не заполнены"
                onChange={confirm.setMonths}
            />
        ) : null}
    </div>
);
