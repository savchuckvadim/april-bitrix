import type { RqLookupParty } from '@/modules/entities/bx-rq/model/dto';
import {
    isIndividualParty,
    partyOptionLabel,
    partyStatusWarning,
} from '@/modules/entities/bx-rq/lib/rq-lookup.util';

export interface PartySummaryRow {
    label: string;
    value: string;
}

/** Найденная запись коротко: название, коды, адрес, статус. */
export interface PartySummary {
    title: string;
    rows: PartySummaryRow[];
    /** Ликвидирована, банкрот, реорганизуется; действующая — null. */
    statusWarning: string | null;
}

const clean = (value: string | null | undefined): string => (value ?? '').trim();

/** Строки сводки: ИНН, КПП, ОГРН (у ИП ОГРНИП), адрес; пустые пропускаются. */
export const partySummary = (party: RqLookupParty): PartySummary => {
    const rows: PartySummaryRow[] = [
        { label: 'ИНН', value: clean(party.inn) },
        { label: 'КПП', value: clean(party.kpp) },
        { label: isIndividualParty(party) ? 'ОГРНИП' : 'ОГРН', value: clean(party.ogrn) },
        { label: 'Адрес', value: clean(party.address) },
    ].filter(row => row.value !== '');
    return {
        title: partyOptionLabel(party).title,
        rows,
        statusWarning: partyStatusWarning(party),
    };
};
