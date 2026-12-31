'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    pickSupplyOption,
    saveSupplyField,
    selectItemToValue,
    selectSupplyFieldSaving,
    setSupplyValue,
    type SupplyFormItem,
} from '@/modules/entities/supply-report-document';

/**
 * Одно поле формы отчёта: правка значения (текст, вариант select) и его
 * запись. Текст пишется, когда менеджер уходит с поля, вариант списка — сразу
 * при выборе. Файл ведёт use-supply-file.
 */
export const useSupplyField = (item: SupplyFormItem) => {
    const dispatch = useAppDispatch();
    const saving = useAppSelector(state => selectSupplyFieldSaving(state, item.code));

    return {
        saving,
        setText: (value: string) => void dispatch(setSupplyValue(item.code, value)),
        save: () => void dispatch(saveSupplyField(item.code)),
        setSelect: (optionCode: string) => {
            const option = item.items?.find(candidate => candidate.code === optionCode) ?? null;
            void dispatch(pickSupplyOption(item.code, selectItemToValue(option)));
        },
    };
};
