'use client';

import { useRef, type ChangeEvent } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    pickSupplyFile,
    selectSupplyFiles,
    supplyFileHref,
    supplyFileNameOf,
    supplyFileOfItem,
    type SupplyFormItem,
} from '@/modules/entities/supply-report-document';

/**
 * Файл формы отчёта (договор, счёт): что приложено, ссылка на файл в Битриксе и
 * действия. Файл только что приложен — ссылка появится при следующем открытии.
 */
export const useSupplyFile = (item: SupplyFormItem) => {
    const dispatch = useAppDispatch();
    const inputRef = useRef<HTMLInputElement>(null);
    const files = useAppSelector(selectSupplyFiles);
    const domain = useAppSelector(state => state.app.domain);
    const picked = files[item.code];

    return {
        inputRef,
        name: picked?.filename ?? supplyFileNameOf(item),
        href: picked ? null : supplyFileHref(domain, supplyFileOfItem(item)),
        choose: () => inputRef.current?.click(),
        onPicked: (event: ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0];
            // окно выбора закрыли без файла: приложенный остаётся
            if (file) void dispatch(pickSupplyFile(item.code, file));
            // тот же файл можно выбрать ещё раз, например после правки
            event.target.value = '';
        },
        remove: () => void dispatch(pickSupplyFile(item.code, null)),
    };
};
