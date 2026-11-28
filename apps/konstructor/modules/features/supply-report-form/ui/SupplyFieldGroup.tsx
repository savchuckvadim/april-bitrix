'use client';

import type { SupplyFormItem } from '@/modules/entities/supply-report-document';
import { SupplyFormField } from './SupplyFormField';

export interface SupplyFieldGroupProps {
    trigger: SupplyFormItem;
    /** Зависимые поля: пусты, пока ответ «Нет» */
    dependents: SupplyFormItem[];
}

/**
 * Вопрос «Создавался ли Договор / Счет» и под ним форма по документу, которая
 * открывается ответом «Да»: файл, дата и номер, результат. Группа занимает всю
 * строку формы, зависимые поля стоят в рамке под вопросом.
 */
export const SupplyFieldGroup = ({ trigger, dependents }: SupplyFieldGroupProps) => (
    <div className="flex flex-col gap-3 sm:col-span-2">
        <div className="sm:max-w-[50%]">
            <SupplyFormField item={trigger} />
        </div>
        {dependents.length ? (
            <div className="grid gap-3 rounded-md border border-border bg-muted/30 p-3 sm:grid-cols-2">
                {dependents.map(item => (
                    <SupplyFormField key={item.code} item={item} />
                ))}
            </div>
        ) : null}
    </div>
);
