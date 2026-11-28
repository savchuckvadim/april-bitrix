'use client';

import { UsersRound } from 'lucide-react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Badge } from '@workspace/ui/components/badge';
import { Button } from '@workspace/ui/components/button';
import { useSupplyContacts } from '../hooks/use-supply-contacts';

/**
 * Контакты клиента для отчёта и заявки RPA: сколько их, откуда (сделка,
 * компания) и чего не хватает. Править контакты нельзя прямо здесь: кнопка
 * ведёт на страницу «Контакты».
 */
export const SupplyContactsCard = () => {
    const card = useSupplyContacts();

    return (
        <SectionCard
            title="Контакты клиента"
            description="Контакты сделки и компании идут в отчёт и в заявку: имя, должность, телефоны, комментарий и признаки."
            tone="complect"
            density="compact"
            actions={
                <Button variant="outline" size="sm" onClick={card.toContacts}>
                    <UsersRound className="h-4 w-4" />
                    Контакты
                </Button>
            }
            state={card.state}
            message={card.message}
        >
            {card.isLoading ? (
                <p className="text-sm text-muted-foreground">Загружаю контакты…</p>
            ) : card.isFailed ? (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-muted-foreground">Контакты не загружены.</span>
                    <Button variant="ghost" size="sm" onClick={card.reload}>
                        Повторить
                    </Button>
                </div>
            ) : card.isEmpty ? (
                <p className="text-sm text-muted-foreground">У сделки и компании нет контактов.</p>
            ) : (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-medium">{card.countText}</span>
                    {card.sourceParts.map(part => (
                        <Badge key={part} variant="outline">
                            {part}
                        </Badge>
                    ))}
                </div>
            )}
        </SectionCard>
    );
};
