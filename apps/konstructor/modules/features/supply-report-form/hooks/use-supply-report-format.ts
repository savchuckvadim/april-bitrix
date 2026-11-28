'use client';

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    SUPPLY_REPORT_FORMAT_OPTIONS,
    chooseSupplyReportFormat,
    parseSupplyReportFormat,
    restoreSupplyReportFormat,
    selectSupplyGenerate,
    selectSupplyReportFormat,
    supplyReportFormatNote,
} from '@/modules/entities/supply-report-document';

/**
 * Переключатель формата отчёта «Word / PDF». Прежний выбор менеджера читается
 * из браузера после монтирования (на сервере и при первом рендере стоит Word,
 * гидратация не расходится). На время формирования выбор заблокирован: отчёт
 * уже собирается в выбранном формате.
 */
export const useSupplyReportFormat = () => {
    const dispatch = useAppDispatch();
    const format = useAppSelector(selectSupplyReportFormat);
    const isGenerating = useAppSelector(selectSupplyGenerate).status === 'generating';

    useEffect(() => {
        dispatch(restoreSupplyReportFormat());
    }, [dispatch]);

    return {
        format,
        options: SUPPLY_REPORT_FORMAT_OPTIONS,
        note: supplyReportFormatNote(format),
        isDisabled: isGenerating,
        // значение приходит строкой из радио-группы; незнакомое игнорируется
        setFormat: (value: string) => {
            const format = parseSupplyReportFormat(value);
            if (format) dispatch(chooseSupplyReportFormat(format));
        },
    };
};
