'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { Spinner } from '@workspace/april-ui/feedback';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { useSupplyForm } from '../hooks/use-supply-form';
import { SupplyFieldGroup } from './SupplyFieldGroup';
import { SupplyFormField } from './SupplyFormField';

/** Форма отчёта о поставке (легаси DocumentSupplyCard): поля для отдела сервиса, договор и счёт группами. */
export const SupplyReportFieldsCard = () => {
    const form = useSupplyForm();

    if (form.isEmpty) return null;

    return (
        <SectionCard
            title="Поставка"
            description="Что передаём в отдел сервиса: продажа, договор, счёт, ситуация у клиента."
            actions={
                <ToneBadge tone={form.saveNote.tone} variant="soft" size="sm" title={form.saveNote.title}>
                    {form.saveNote.text}
                </ToneBadge>
            }
            tone="complect"
            state={form.error ? 'error' : undefined}
            message={form.error}
        >
            {form.isLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Spinner size="sm" />
                    Загружаю форму…
                </div>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                    {form.blocks.map(block =>
                        block.kind === 'group' ? (
                            <SupplyFieldGroup
                                key={block.trigger.code}
                                trigger={block.trigger}
                                dependents={block.dependents}
                            />
                        ) : (
                            <SupplyFormField key={block.item.code} item={block.item} />
                        ),
                    )}
                </div>
            )}
        </SectionCard>
    );
};
