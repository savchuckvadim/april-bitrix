'use client';

import { useCallback } from 'react';
import type { RqLookupBank } from '../../model/dto';
import { RqLookupHelper } from '../api/rq-lookup-helper';
import { useLookup } from './use-lookup';

const helper = new RqLookupHelper();

/** Банк по БИК. Запрос уходит только по вызову `find`. */
export const useBankLookup = () => {
    const lookup = useLookup<RqLookupBank | null>(null);
    const { run } = lookup;
    const find = useCallback((bic: string) => run(domain => helper.byBic(domain, bic)), [run]);
    return { status: lookup.status, bank: lookup.result, failure: lookup.failure, find, reset: lookup.reset };
};
