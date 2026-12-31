import { ufKey, type PBXField } from '@workspace/pbx';
import { appActions } from '@/modules/app/model/AppSlice';
import type { AppThunk, RootState } from '@/modules/app/model/store';
// прямыми путями: модуль берут слушатели оболочки, баррель сделки тянет хуки
import { removeDealFile, writeDealFile } from '../../deal/lib/service/deal-file.service';
import { readDeal } from '../../deal/lib/service/deal-read.service';
import { fileToBase64 } from '../lib/supply-contacts.util';
import { supplyDealFieldOf } from '../lib/supply-field-store.util';
import {
    supplyFileOfItem,
    supplyFileValue,
    supplyStoredFileOf,
    type SupplyStoredFile,
} from '../lib/supply-file-value.util';
import { supplyDealFieldsOf } from '../lib/supply-sources.util';
import type { SupplyFormItem } from './dto';
import { persistSupplyDraft } from './SupplyDraftThunk';
import { supplyReportActions } from './SupplyReportSlice';

/**
 * Файлы блока «Поставка» (текущий договор и счёт). Приложенный файл сразу
 * пишется в файловое поле сделки и виден при следующем открытии. Раньше он жил
 * только на странице до запуска процесса поставки: закрыли конструктор — файл
 * нужно было прикладывать снова.
 */

interface FileTarget {
    dealId: number;
    item: SupplyFormItem;
    field: PBXField;
}

/** Куда пишется файл поля; сделки, поля формы или поля на портале нет — null. */
const fileTargetOf = (state: RootState, code: string): FileTarget | null => {
    const { dealId } = state.app;
    const item = state.supplyReport.items.find(entry => entry.code === code && entry.type === 'file');
    const field = item ? supplyDealFieldOf(supplyDealFieldsOf(state), item) : null;
    return dealId && item && field ? { dealId, item, field } : null;
};

/** Файл, который лежит в поле сделки в сторе. */
const storedInDeal = (state: RootState, field: PBXField): SupplyStoredFile | null =>
    supplyStoredFileOf(state.app.bitrix.deal?.[ufKey(field)]);

/**
 * Поле сделки перечитывается после записи: Битрикс на неверный файл ошибкой не
 * отвечает, а id и ссылки новый файл получает только там. Сделка не
 * прочиталась — undefined: запись прошла, проверить её нечем.
 */
const readStoredFile = async (dealId: number, key: string): Promise<{ raw: unknown } | undefined> => {
    const deal = await readDeal(dealId);
    return deal ? { raw: deal[key] } : undefined;
};

/** Приложенный файл → сделка (`file`), или файл убирается из неё (null). */
const writeFile = async (
    { dealId, field }: FileTarget,
    file: { filename: string; base64: string } | null,
    stored: SupplyStoredFile | null,
): Promise<{ raw: unknown } | undefined> => {
    const key = ufKey(field);
    if (file) await writeDealFile(dealId, key, file);
    else if (stored) await removeDealFile(dealId, key, stored.id);
    const fresh = await readStoredFile(dealId, key);
    if (!fresh) return undefined;
    const now = supplyStoredFileOf(fresh.raw);
    if (file && !now) throw new Error('Битрикс не принял файл');
    if (!file && now) throw new Error('уберите его в карточке сделки');
    return fresh;
};

/**
 * Файл поля → сделка: приложенный записывается, снятый убирается. Пока поле
 * пишется, новый выбор ждёт: после записи уходит последний. Сбой виден в блоке:
 * приложенный файл остаётся в форме и уйдёт с заявкой как раньше, неубранный
 * возвращается в форму.
 */
export const saveSupplyFile =
    (code: string): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const target = fileTargetOf(state, code);
        if (!target) return;
        if (state.supplyReport.saving.includes(code)) {
            dispatch(supplyReportActions.fieldResaveQueued(code));
            return;
        }
        const file = state.supplyReport.files[code] ?? null;
        const stored = storedInDeal(state, target.field);
        if (!file && !stored) return;
        const isSameDeal = () => getState().app.dealId === target.dealId;

        dispatch(supplyReportActions.fieldSaving(code));
        try {
            const fresh = await writeFile(target, file, stored);
            // пока файл писался, открыли другую сделку: её поля не трогаем
            if (!isSameDeal()) return;
            if (fresh) dispatch(appActions.patchDeal({ [ufKey(target.field)]: fresh.raw }));
            else if (!file) dispatch(appActions.patchDeal({ [ufKey(target.field)]: null }));
            const saved = supplyStoredFileOf(fresh?.raw);
            dispatch(
                supplyReportActions.fileNamed({
                    code,
                    file: file && saved ? { fileId: saved.id, name: file.filename } : null,
                }),
            );
            dispatch(supplyReportActions.fieldSaved(code));
            // имя файла Битрикс в поле не отдаёт, его помнит черновик
            await dispatch(persistSupplyDraft(code));
        } catch (error) {
            if (!isSameDeal()) return;
            const reason = error instanceof Error ? `: ${error.message}` : '';
            console.warn('supply-report: файл не записан в сделку', code, error);
            if (!file && stored && !getState().supplyReport.files[code]) {
                const value = supplyFileValue(stored, getState().supplyReport.draft[code]);
                dispatch(supplyReportActions.setValue({ code, value }));
            }
            dispatch(
                supplyReportActions.fieldSaveFailed({
                    code,
                    message: `Файл «${target.item.name}» не ${file ? 'записан в сделку' : 'убран из сделки'}${reason}`,
                }),
            );
        }
        if (getState().supplyReport.resaveQueued.includes(code)) {
            dispatch(supplyReportActions.fieldResaveTaken(code));
            await dispatch(saveSupplyFile(code));
        }
    };

/** Файл формы (договор / счёт): в форму и сразу в сделку; null — убрать файл из формы и из сделки. */
export const pickSupplyFile =
    (code: string, file: File | null): AppThunk<Promise<void>> =>
    async dispatch => {
        const picked = file ? { filename: file.name, base64: await fileToBase64(file) } : null;
        dispatch(supplyReportActions.setFile({ code, file: picked }));
        dispatch(supplyReportActions.touch(code));
        await dispatch(saveSupplyFile(code));
    };

/**
 * Свежие ссылки на файлы сделки перед отправкой в процесс поставки: ключ в
 * ссылке живёт около часа, а форма бывает открыта дольше. Приложенное в этой
 * сессии уходит содержимым, для него ссылка не нужна. Сделка не прочиталась —
 * остаются прежние ссылки.
 */
export const refreshSupplyFileLinks = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const { dealId } = getState().app;
    const linked = getState().supplyReport.items.filter(item => supplyFileOfItem(item));
    if (!dealId || !linked.length) return;
    const deal = await readDeal(dealId);
    if (!deal || getState().app.dealId !== dealId) return;
    for (const { code } of linked) {
        const target = fileTargetOf(getState(), code);
        // пока сделка читалась, менеджер приложил другой файл: он уйдёт содержимым
        if (!target || !supplyFileOfItem(target.item)) continue;
        const key = ufKey(target.field);
        dispatch(appActions.patchDeal({ [key]: deal[key] }));
        const stored = supplyStoredFileOf(deal[key]);
        const value = stored ? supplyFileValue(stored, getState().supplyReport.draft[code]) : null;
        dispatch(supplyReportActions.setValue({ code, value }));
    }
};
