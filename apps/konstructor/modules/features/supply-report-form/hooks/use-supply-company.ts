'use client';

import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { updateCompanyChoice } from '@/modules/entities/client-card';
import { selectSupplyCompanyFields } from '@/modules/entities/supply-report-document';
import { companyChoiceError } from '../lib/company-choice-error.util';

/**
 * Блок «Клиент» отчёта: поля компании, запись сразу по выбору. Пока поле
 * пишется, оно закрыто; отказ Битрикса возвращает прежнее значение, причина —
 * под заголовком карточки.
 */
export const useSupplyCompany = () => {
    const dispatch = useAppDispatch();
    const fields = useAppSelector(selectSupplyCompanyFields);
    const [savingCodes, setSavingCodes] = useState<string[]>([]);
    const [error, setError] = useState<string | null>(null);

    const select = async (code: string, optionCode: string) => {
        const field = fields.find(item => item.code === code);
        // список вариантов сменился — Radix зовёт обработчик и с пустым значением
        if (!field || !optionCode || optionCode === field.value) return;
        setError(null);
        setSavingCodes(codes => [...codes, code]);
        const outcome = await dispatch(updateCompanyChoice(code, optionCode));
        setSavingCodes(codes => codes.filter(item => item !== code));
        if (outcome !== 'saved') setError(companyChoiceError(field.label, outcome));
    };

    return { fields, savingCodes, error, select };
};
