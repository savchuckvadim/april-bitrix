import type { AppThunk } from '@/modules/app/model/store';
// прямыми путями: модуль берут слушатели оболочки, баррели тянут лишнее
import { selectIsServiceSmartMode, selectServiceSmartId } from '../../service-offer/model/ServiceOfferSlice';
import { selectOpenPeriod } from '../../service-offer/model/period-fields.selectors';
import { selectIsCurrentPeriod } from '../../service-offer/model/period.selectors';
import { saveSnapshot } from '../../snapshot/model/SnapshotThunk';
import { isSameSupplyDraft } from '../lib/supply-draft.util';
import { supplyReportActions } from './SupplyReportSlice';

/**
 * Черновик блока «Поставка» → слепок сделки сразу после правки поля `code`: до
 * этого он ждал сохранения сделки, и закрытый конструктор терял «Дату и номер»
 * счёта. На сервере уже то же самое — запроса нет. Без сделки писать некуда:
 * черновик уйдёт со слепком, когда её создадут. У «следующего периода», элемент
 * которого ещё не создан, своей записи нет, а чужую (самой сделки) его черновик
 * не трогает: он уйдёт с первым сохранением периода. В текущем периоде отдела
 * сервиса отчёт не делают, и слепок действующего комплекта блок не переписывает.
 */
export const persistSupplyDraft =
    (code: string): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const { draft, savedDraft, items } = state.supplyReport;
        if (!state.app.dealId || isSameSupplyDraft(draft, savedDraft)) return;
        if (selectIsCurrentPeriod(state)) return;
        if (selectIsServiceSmartMode(state) && !selectServiceSmartId(state)) return;
        const period = selectOpenPeriod(state);
        dispatch(supplyReportActions.fieldSaving(code));
        // вариант комплекта черновиков документов не хранит: вторая запись ему не нужна
        const isSaved = await dispatch(saveSnapshot({ variantsWrittenByCaller: true }));
        // пока слепок писался, открыли другой период: у его блока свои отметки
        if (selectOpenPeriod(getState()) !== period) return;
        if (isSaved) {
            dispatch(supplyReportActions.fieldSaved(code));
            return;
        }
        const reason = getState().snapshot.saveError ?? 'сборка не записана';
        const name = items.find(item => item.code === code)?.name ?? code;
        dispatch(
            supplyReportActions.fieldSaveFailed({
                code,
                message: `Поле «${name}» не сохранено: ${reason}`,
            }),
        );
    };
