'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { useSupplyCompany } from '../hooks/use-supply-company';
import { SupplySelectField } from './SupplySelectField';

/**
 * Поля компании в отчёте о поставке: какие из них показать, решает портал.
 * Выбор сразу пишется в компанию, отсюда его берут отчёт и заявка.
 */
export const SupplyCompanyCard = () => {
    const company = useSupplyCompany();

    return (
        <SectionCard
            title="Клиент"
            actions={
                <ToneBadge
                    tone="success"
                    variant="soft"
                    size="sm"
                    title="Значение записывается в карточку компании Bitrix, как только вы его выбрали"
                >
                    сохраняется в компанию сразу
                </ToneBadge>
            }
            tone="complect"
            state={company.error ? 'error' : undefined}
            message={company.error}
        >
            <div className="grid gap-3 sm:grid-cols-2">
                {company.fields.map(field => {
                    const isSaving = company.savingCodes.includes(field.code);
                    return (
                        <SupplySelectField
                            key={field.code}
                            id={`supply-company-${field.code}`}
                            label={field.label}
                            required={field.required}
                            saving={isSaving}
                            disabled={isSaving}
                            value={field.value ?? ''}
                            placeholder={field.isUnknownValue ? 'Другое значение из Битрикса' : undefined}
                            options={field.options}
                            onSelect={optionCode => void company.select(field.code, optionCode)}
                        />
                    );
                })}
            </div>
        </SectionCard>
    );
};
