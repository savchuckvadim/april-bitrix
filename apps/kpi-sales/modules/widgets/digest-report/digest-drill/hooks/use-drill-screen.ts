'use client';

import { useMemo, useState } from 'react';
import { useDigestData } from '../../lib/digest-data.context';
import type { DigestDrillTarget } from '../../lib/digest-drill.util';
import { normalizeQuery } from '../lib/drill-list.util';
import { drillDescription, drillTitle } from '../lib/drill-screen.util';

/** Экран «что за числом»: сотрудник, заголовок и поиск. */
export const useDrillScreen = (target: DigestDrillTarget) => {
    const { rows, date } = useDigestData();
    const [search, setSearch] = useState('');

    const row = useMemo(
        () => rows.find(item => item.userId === target.userId) ?? null,
        [rows, target.userId],
    );

    return {
        row,
        title: drillTitle(row?.name ?? 'Сотрудник', target.code, date),
        description: drillDescription(target.code),
        search,
        setSearch,
        query: normalizeQuery(search),
    };
};
