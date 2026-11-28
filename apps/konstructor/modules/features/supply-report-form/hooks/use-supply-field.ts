'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    pickSupplyFile,
    selectItemToValue,
    selectSupplyFiles,
    setSupplyValue,
    type SupplyFormItem,
} from '@/modules/entities/supply-report-document';

/** Одно поле формы отчёта: приложенный файл и правка значения (текст, вариант select, файл). */
export const useSupplyField = (item: SupplyFormItem) => {
    const dispatch = useAppDispatch();
    const files = useAppSelector(selectSupplyFiles);

    return {
        file: files[item.code],
        setText: (value: string) => dispatch(setSupplyValue(item.code, value)),
        setSelect: (optionCode: string) => {
            const option = item.items?.find(candidate => candidate.code === optionCode) ?? null;
            dispatch(setSupplyValue(item.code, selectItemToValue(option)));
        },
        pickFile: (file: File | null) => void dispatch(pickSupplyFile(item.code, file)),
    };
};
