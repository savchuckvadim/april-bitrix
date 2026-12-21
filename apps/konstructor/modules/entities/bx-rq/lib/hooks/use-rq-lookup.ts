'use client';

import { useCallback } from 'react';
import type { RqLookupParty } from '../../model/dto';
import { RqLookupHelper } from '../api/rq-lookup-helper';
import { useLookup } from './use-lookup';

const helper = new RqLookupHelper();
const NO_ITEMS: RqLookupParty[] = [];

/** Организации и ИП по ИНН. Запрос уходит только по вызову `find`. */
export const useRqLookup = () => {
    const lookup = useLookup<RqLookupParty[]>(NO_ITEMS);
    const { run } = lookup;
    const find = useCallback(
        (inn: string, kpp?: string) => run(domain => helper.byInn(domain, inn, kpp)),
        [run],
    );
    return { status: lookup.status, items: lookup.result, failure: lookup.failure, find, reset: lookup.reset };
};
