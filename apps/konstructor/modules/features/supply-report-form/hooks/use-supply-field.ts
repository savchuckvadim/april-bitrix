'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    pickSupplyFile,
    pickSupplyOption,
    saveSupplyField,
    selectItemToValue,
    selectSupplyFiles,
    selectSupplySavingField,
    setSupplyValue,
    type SupplyFormItem,
} from '@/modules/entities/supply-report-document';

/**
 * Одно поле формы отчёта: приложенный файл, правка значения (текст, вариант
 * select, файл) и запись в сделку. Текст пишется, когда менеджер уходит с
 * поля, вариант списка — сразу при выборе.
 */
export const useSupplyField = (item: SupplyFormItem) => {
    const dispatch = useAppDispatch();
    const files = useAppSelector(selectSupplyFiles);
    const saving = useAppSelector(state => selectSupplySavingField(state) === item.code);

    return {
        file: files[item.code],
        saving,
        setText: (value: string) => void dispatch(setSupplyValue(item.code, value)),
        save: () => void dispatch(saveSupplyField(item.code)),
        setSelect: (optionCode: string) => {
            const option = item.items?.find(candidate => candidate.code === optionCode) ?? null;
            void dispatch(pickSupplyOption(item.code, selectItemToValue(option)));
        },
        pickFile: (file: File | null) => void dispatch(pickSupplyFile(item.code, file)),
    };
};
