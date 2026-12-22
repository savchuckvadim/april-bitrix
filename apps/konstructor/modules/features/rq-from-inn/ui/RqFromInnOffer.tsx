'use client';

import { Loader2, Search } from 'lucide-react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';

export interface RqFromInnOfferProps {
    /** ИНН компании (цифры из `op_inn`). */
    inn: string;
    /** Что будет по нажатию: про реестр — только при включённом поиске. */
    note: string;
    /** Идёт поиск по ИНН: кнопка крутится. */
    searching: boolean;
    onStart: () => void;
}

/** Блок на экране реквизитов: ИНН в компании записан, а реквизитов ещё нет. */
export const RqFromInnOffer = ({ inn, note, searching, onStart }: RqFromInnOfferProps) => (
    <SectionCard
        title="Реквизиты по ИНН"
        description={`В компании указан ИНН ${inn}, реквизитов пока нет.`}
        tone="info"
        accent
        wrapActions
        actions={
            <Button size="sm" onClick={onStart} disabled={searching}>
                {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                Создать реквизиты по ИНН
            </Button>
        }
    >
        <p className="text-sm text-muted-foreground">{note}</p>
    </SectionCard>
);
