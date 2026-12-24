import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { CalculationInfo } from '@/modules/shared/lib/calculation-info/calculation-info';
import type { ReportLoadFailure } from '@/modules/shared/lib/report-load-failure/report-load-failure';
import { ReportCallingData } from '../type/calling-type';

export type CallingStatisticsState = typeof initialState;

const initialState = {
    items: null as ReportCallingData[] | null,
    isFetched: false,
    isLoading: false as boolean,
    /**
     * Запрос статистики по действующему ключу не удался (ошибка расчёта или
     * сбой запроса). Пока отметка стоит, загрузка «по необходимости» этот
     * ключ не повторяет — только явное действие («Повторить», «Применить»,
     * «Пересчитать», смена фильтра). Снимается новым запросом и данными.
     * null — не падал; вид и keepsData — см. ReportLoadFailure.
     */
    failure: null as ReportLoadFailure | null,
    /**
     * Сведения о расчёте статистики (когда рассчитана, период закрыт).
     * null — сервер их не прислал: период открытый или сервер старый.
     */
    calculation: null as CalculationInfo | null,
    /**
     * Сервер уже отвечал на запрос статистики с открытия страницы: «в
     * очереди», цифрами или ошибкой. До первого ответа вкладку «Звонки»
     * держит заставка, потом — никогда (блок показывает своё состояние).
     */
    isAnswered: false as boolean,
};

interface FetchedPayload {
    items: ReportCallingData[] | null;
    calculation: CalculationInfo | null;
}

const callingStatisticsSlice = createSlice({
    name: 'callingStatistics',
    initialState,
    reducers: {
        /** Загрузка статистики; начало нового запроса снимает отметку ошибки. */
        setLoading: (
            state: CallingStatisticsState,
            action: PayloadAction<boolean>,
        ) => {
            state.isLoading = action.payload;
            if (action.payload) state.failure = null;
        },
        /**
         * Запрос по действующему ключу не удался — см. failure. Данные не
         * трогаются: у нового ключа они уже очищены, а у загруженного
         * (упал «Пересчитать») остаются валидными для периода.
         */
        setFailed: (
            state: CallingStatisticsState,
            action: PayloadAction<ReportLoadFailure>,
        ) => {
            state.isLoading = false;
            state.isAnswered = true;
            state.failure = action.payload;
        },
        /** Сервер ответил «в очереди»: заставка больше не нужна. */
        setAnswered: (state: CallingStatisticsState) => {
            state.isAnswered = true;
        },
        /**
         * Запрошен новый ключ (период/сотрудники): статистика и сведения о
         * расчёте относятся к прежнему и до ответа не показываются. isFetched
         * не трогается: «ответ был» переживает перезапрос. Отметка ошибки
         * относилась к прежнему запросу и тоже снимается.
         */
        clearData: (state: CallingStatisticsState) => {
            state.items = null;
            state.calculation = null;
            state.failure = null;
        },
        /**
         * Данные статистики вместе со сведениями о расчёте. Без сведений
         * (ответ без полей, снимок публичной ссылки) прежние сведения
         * очищаются: они относились к другим данным. Ответ пришёл — загрузка
         * закончена, как у событий (setFetchedReport): кто читает стор по
         * этому действию (награды), уже видит статистику готовой.
         */
        setFetched: {
            reducer: (
                state: CallingStatisticsState,
                action: PayloadAction<FetchedPayload>,
            ) => {
                state.items = action.payload.items;
                state.calculation = action.payload.calculation;
                state.isFetched = true;
                state.isAnswered = true;
                state.isLoading = false;
                state.failure = null;
            },
            prepare: (
                items: ReportCallingData[] | null,
                calculation: CalculationInfo | null = null,
            ) => ({ payload: { items, calculation } }),
        },
    },
});

export const callingStatisticsActions = callingStatisticsSlice.actions;
export default callingStatisticsSlice.reducer;
