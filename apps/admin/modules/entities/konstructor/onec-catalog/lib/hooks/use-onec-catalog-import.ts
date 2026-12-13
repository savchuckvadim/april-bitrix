'use client';

import { useState } from 'react';
import type { OnecImportReport, OnecImportRun } from '../../model';
import { importStepHint, importTotals } from '../onec-import-report.util';
import { useImportOnecCatalog } from './use-onec-catalog';

/**
 * Загрузка выгрузки в два шага: «Проверить» (dryRun) показывает отчёт,
 * «Сохранить» доступно, только когда проверен именно выбранный сейчас файл
 * и в нём есть изменения. Новый файл сбрасывает отчёт.
 */
export const useOnecCatalogImport = (portalId: number) => {
    const mutation = useImportOnecCatalog(portalId);
    const [file, setFile] = useState<File | null>(null);
    const [report, setReport] = useState<OnecImportReport | null>(null);
    const [checkedFile, setCheckedFile] = useState<File | null>(null);
    const [applied, setApplied] = useState(false);
    /** Смена ключа пересоздаёт поле выбора файла — так оно очищается. */
    const [inputKey, setInputKey] = useState(0);

    const selectFile = (next: File | null) => {
        setFile(next);
        setReport(null);
        setCheckedFile(null);
        setApplied(false);
        mutation.reset();
    };

    const clearFile = () => {
        selectFile(null);
        setInputKey(key => key + 1);
    };

    const run = (dryRun: boolean) => {
        if (!file) return;
        mutation.mutate(
            { file, dryRun },
            {
                onSuccess: result => {
                    setReport(result);
                    setCheckedFile(file);
                    setApplied(!dryRun);
                },
            },
        );
    };

    const running: OnecImportRun | null = mutation.isPending
        ? mutation.variables?.dryRun
            ? 'check'
            : 'apply'
        : null;
    const isChecked = file !== null && checkedFile === file;
    const hasChanges = report ? importTotals(report).hasChanges : false;

    return {
        inputKey,
        file,
        report,
        applied,
        running,
        hint: importStepHint({
            hasFile: file !== null,
            isChecked,
            hasChanges,
            applied,
        }),
        canCheck: file !== null && running === null,
        canApply: isChecked && hasChanges && !applied && running === null,
        selectFile,
        clearFile,
        check: () => run(true),
        apply: () => run(false),
    };
};
