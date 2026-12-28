import { APP_DEP } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { selectLightHandoverEnabled } from '../../app-settings/model/AppSettingsSlice';

/**
 * Облегчённая передача в отдел сервиса: настройка портала включена, сделка
 * отдела продаж. Сервисную сделку создаёт окно передачи, заявки RPA нет.
 * Перезаключение сервисного отдела оформляется заявкой при любой настройке.
 */
export const selectIsLightHandover = (state: RootState): boolean =>
    state.app.department === APP_DEP.SALES && selectLightHandoverEnabled(state);

/**
 * Файл готового отчёта, с которым открывается окно передачи. null — отчёта
 * ещё нет, он устарел, галка процесса снята или передача идёт заявкой.
 */
export const selectHandoverReportFile = (state: RootState): string | null => {
    const { generate, needProcess } = state.supplyReport;
    return needProcess && generate.status === 'done' && selectIsLightHandover(state) ? generate.file : null;
};
