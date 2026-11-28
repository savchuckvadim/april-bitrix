'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { SectionCard } from '@workspace/april-ui/surfaces';
import type { ContractDealField, DealFieldRowLayout } from '@/modules/entities/contract-document';
import { useContractDealFields } from '../hooks/use-contract-deal-fields';
import { ContractDealFieldInput } from './ContractDealFieldInput';

export interface ContractDealFieldsCardProps {
    /** Состав полей: договор (по умолчанию) или отчёт о поставке */
    fields?: ContractDealField[];
    /** Строки раскладки полей; без неё поля текут по сетке в две колонки */
    layout?: DealFieldRowLayout;
    title?: string;
}

/**
 * Карточка Bitrix-полей документа (легаси DocumentPBXCard): даты, ответственный, email. Номер договора стоит в итоге экрана.
 * По раскладке пара стоит в одной строке в две колонки, на узком экране строка
 * складывается в столбик и пара остаётся подряд.
 */
export const ContractDealFieldsCard = ({
    fields,
    layout,
    title = 'Сделка',
}: ContractDealFieldsCardProps) => {
    const form = useContractDealFields(fields, layout);

    return (
        <SectionCard
            title={title}
            actions={
                <ToneBadge tone={form.saveNote.tone} variant="soft" size="sm" title={form.saveNote.title}>
                    {form.saveNote.text}
                </ToneBadge>
            }
            tone="complect"
            state={form.saveError ? 'error' : undefined}
            message={form.saveError}
        >
            <div className="flex flex-col gap-3">
                {form.rows.map(row => (
                    <div key={row.map(field => field.code).join('|')} className="grid gap-3 sm:grid-cols-2">
                        {row.map(field => (
                            <ContractDealFieldInput
                                key={field.code}
                                id={`contract-${field.code}`}
                                label={field.label}
                                type={field.type}
                                value={field.value}
                                required={field.required}
                                saving={form.savingField === field.code}
                                onChange={value => form.setValue(field.code, value)}
                                onBlur={() => form.save(field.code)}
                            />
                        ))}
                    </div>
                ))}
            </div>
        </SectionCard>
    );
};
