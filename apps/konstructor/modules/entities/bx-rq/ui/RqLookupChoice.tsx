'use client';

import { Button } from '@workspace/ui/components/button';
import type { RqLookupParty } from '../model/dto';
import { partyOptionLabel } from '../lib/rq-lookup.util';

export interface RqLookupChoiceProps {
    items: readonly RqLookupParty[];
    onChoose: (party: RqLookupParty) => void;
}

/** У организации несколько записей (головная и филиалы): менеджер выбирает нужную. */
export const RqLookupChoice = ({ items, onChoose }: RqLookupChoiceProps) => (
    <div className="space-y-2 text-sm">
        <p className="font-medium">По этому ИНН найдено несколько записей. Выберите нужную:</p>
        <ul className="space-y-1">
            {items.map((party, index) => {
                const { title, meta } = partyOptionLabel(party);
                return (
                    <li key={`${party.ogrn ?? 'no-ogrn'}-${party.kpp ?? ''}-${index}`}>
                        <Button
                            type="button"
                            variant="outline"
                            className="h-auto w-full flex-col items-start whitespace-normal py-2 text-left"
                            onClick={() => onChoose(party)}
                        >
                            <span>{title}</span>
                            {meta ? <span className="text-xs text-muted-foreground">{meta}</span> : null}
                        </Button>
                    </li>
                );
            })}
        </ul>
    </div>
);
