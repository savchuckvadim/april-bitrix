import {
    createSlice,
    type ActionCreatorWithPayload,
    type ActionCreatorWithoutPayload,
    type PayloadAction,
    type Reducer,
} from '@reduxjs/toolkit';

export interface SaleSourceState {
    /**
     * Чья форма отчёта (дело и клиент), к которой относятся отметки; другая
     * форма — отметки не действуют, работает предвыбор по презентациям.
     */
    eventKey: string | null;
    /**
     * Ручные отметки источников: код → отмечен. Своя карта, отдельная от
     * «Признаков»: у признака с двумя ролями («Юрфорум») чип признака и чип
     * источника — разные отметки.
     */
    overrides: Record<string, boolean>;
}

const initialState: SaleSourceState = { eventKey: null, overrides: {} };

export interface SetSaleSourcePayload {
    eventKey: string;
    code: string;
    checked: boolean;
}

/**
 * Источник продажи в отчёте о продаже (блок «Источник продажи»): хранятся
 * только ручные отметки — остальное считается по каталогу и записям
 * проведённых презентаций (lib/sale-source-options).
 */
const saleSourceSlice = createSlice({
    name: 'saleSource',
    initialState,
    reducers: {
        setSource(state, action: PayloadAction<SetSaleSourcePayload>) {
            const { eventKey, code, checked } = action.payload;
            if (state.eventKey !== eventKey) {
                state.eventKey = eventKey;
                state.overrides = {};
            }
            state.overrides[code] = checked;
        },
        reset: () => initialState,
    },
});

/* Экспорты аннотированы явно — TS2742 (immer из pnpm-пути). */
export const saleSourceActions: {
    setSource: ActionCreatorWithPayload<
        SetSaleSourcePayload,
        'saleSource/setSource'
    >;
    reset: ActionCreatorWithoutPayload<'saleSource/reset'>;
} = saleSourceSlice.actions;

export const saleSourceReducer: Reducer<SaleSourceState> =
    saleSourceSlice.reducer;
