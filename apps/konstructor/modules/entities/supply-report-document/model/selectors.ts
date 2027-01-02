import type { SupplyReportState } from './SupplyReportSlice';

interface WithSupplyReport {
    supplyReport: SupplyReportState;
}

export const selectSupplyFormStatus = (state: WithSupplyReport) => state.supplyReport.formStatus;
export const selectSupplyItems = (state: WithSupplyReport) => state.supplyReport.items;
export const selectSupplyFiles = (state: WithSupplyReport) => state.supplyReport.files;
export const selectSupplyGenerate = (state: WithSupplyReport) => state.supplyReport.generate;
export const selectSupplyNeedProcess = (state: WithSupplyReport) => state.supplyReport.needProcess;
export const selectSupplyRpaId = (state: WithSupplyReport) => state.supplyReport.rpaId;
export const selectSupplyRpaSearch = (state: WithSupplyReport) => state.supplyReport.rpaSearch;
export const selectSupplyReportFormat = (state: WithSupplyReport) => state.supplyReport.format;
/** Поле сейчас пишется в сделку: крутилка у каждого поля своя. */
export const selectSupplyFieldSaving = (state: WithSupplyReport, code: string) =>
    state.supplyReport.saving.includes(code);
/** Какие поля не записались в сделку; null — записались все. */
export const selectSupplySaveError = (state: WithSupplyReport): string | null =>
    Object.values(state.supplyReport.saveErrors).join('. ') || null;
