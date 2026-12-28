'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectBuildErrors } from '../model/build-errors.selectors';

/** Тексты ошибок состава одного товара; ошибок нет — пусто. */
export const useRowErrors = (rowKey: string): string[] => {
    const errors = useAppSelector(selectBuildErrors);
    return useMemo(
        () => errors.filter(error => error.rowKey === rowKey).map(error => error.message),
        [errors, rowKey],
    );
};
