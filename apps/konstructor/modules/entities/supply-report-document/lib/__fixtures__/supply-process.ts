import type { RootState } from '@/modules/app/model/store';

/**
 * Менеджер включил «Запустить процесс поставки». По умолчанию галка выключена,
 * поэтому тесты, где важна заявка, включают её явно.
 */
export const withSupplyProcess = (state: RootState): RootState => ({
    ...state,
    supplyReport: { ...state.supplyReport, needProcess: true },
});
