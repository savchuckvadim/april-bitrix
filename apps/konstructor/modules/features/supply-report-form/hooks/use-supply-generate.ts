'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { openDealPage, runDocumentToDeal } from '@/modules/app/model/document-run.thunk';
import {
    generateSupplyReport,
    selectIsLightHandover,
    selectReportVariantsNote,
    selectSupplyGenerate,
    selectSupplyNeedProcess,
    selectSupplyReportFormat,
    selectSupplyRpaId,
    selectSupplyRpaSearch,
    supplyReportActions,
    supplyReportBlocker,
    supplyReportLinkLabel,
    supplyReportValidationErrors,
} from '@/modules/entities/supply-report-document';
import { useServiceHandover } from '@/modules/features/service-handover';
import { supplyProcessNote } from '../lib/supply-process-note';

/**
 * «Сформировать отчёт»: generate-document (+ init-supply, если включён
 * процесс поставки), затем в Битриксе — уход в сделку; вне — ссылка на файл
 * отчёта (Word или PDF по выбору менеджера). До заявки что-то не дошло (файлы
 * на Диск, контакты) — менеджер остаётся на экране и читает предупреждение. При
 * облегчённой передаче вместо заявки после отчёта открывается окно «Передать в
 * отдел сервиса», в сделку уводит уже оно.
 */
export const useSupplyGenerate = () => {
    const dispatch = useAppDispatch();
    const generate = useAppSelector(selectSupplyGenerate);
    const blocker = useAppSelector(supplyReportBlocker);
    const errors = useAppSelector(supplyReportValidationErrors);
    const variantsNote = useAppSelector(selectReportVariantsNote);
    const needProcess = useAppSelector(selectSupplyNeedProcess);
    const rpaId = useAppSelector(selectSupplyRpaId);
    const rpaSearch = useAppSelector(selectSupplyRpaSearch);
    const format = useAppSelector(selectSupplyReportFormat);
    const isLightHandover = useAppSelector(selectIsLightHandover);
    const handover = useServiceHandover();
    const opensHandover = needProcess && isLightHandover;

    // экран загрузки на всё время, повторное нажатие не запускает второй документ
    const run = async () => {
        const isDone = await dispatch(
            runDocumentToDeal('Формирую отчёт о поставке…', () => dispatch(generateSupplyReport()), {
                stay: state => opensHandover || selectSupplyGenerate(state).warnings.length > 0,
            }),
        );
        if (isDone && opensHandover) handover.open();
    };

    return {
        blocker,
        missing: errors,
        /** Что из вариантов сделки в отчёт или заявку не войдёт: подпись к доступной кнопке */
        variantsNote: blocker ? null : variantsNote,
        needProcess,
        setNeedProcess: (value: boolean) => dispatch(supplyReportActions.setNeedProcess(value)),
        // что будет после отчёта: окно передачи или заявка RPA
        processNote: supplyProcessNote({ needProcess, isLightHandover, rpaId, rpaSearch }),
        handover,
        isGenerating: generate.status === 'generating',
        isDone: generate.status === 'done',
        error: generate.status === 'error' ? generate.error : null,
        link: generate.link,
        // смена формата сбрасывает готовый отчёт, поэтому формат ссылки равен выбранному
        linkLabel: supplyReportLinkLabel(format),
        createdRpaId: generate.rpaId,
        warnings: generate.warnings,
        toDeal: () => void dispatch(openDealPage()),
        run,
    };
};
