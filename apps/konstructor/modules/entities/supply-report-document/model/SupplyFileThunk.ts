import { ufKey, type PBXField } from '@workspace/pbx';
import type { AppThunk, RootState } from '@/modules/app/model/store';
// прямыми путями: модуль берут слушатели оболочки, баррель сервисного периода тянет слепок
import { patchPeriodValues } from '../../service-offer/model/PeriodFieldThunk';
import {
    isSamePeriodPlace,
    selectPeriodFields,
    selectPeriodPlace,
    selectPeriodValues,
} from '../../service-offer/model/period-fields.selectors';
import { selectIsCurrentPeriod } from '../../service-offer/model/period.selectors';
import {
    readPeriodEntity,
    removePeriodFile,
    writePeriodFile,
} from '../../service-offer/lib/service/period-entity.service';
import type { PeriodPlace, ServicePeriodMode } from '../../service-offer/model/types';
import { fileToBase64 } from '../lib/supply-contacts.util';
import { supplyDealFieldOf } from '../lib/supply-field-store.util';
import {
    supplyFileOfItem,
    supplyFileValue,
    supplyStoredFileOf,
    type SupplyStoredFile,
} from '../lib/supply-file-value.util';
import type { SupplyFormItem } from './dto';
import { persistSupplyDraft } from './SupplyDraftThunk';
import { supplyReportActions } from './SupplyReportSlice';
import type { SupplyFormFile } from './types';

/**
 * Файлы блока «Поставка» (текущий договор и счёт). Приложенный файл сразу
 * пишется в файловое поле сделки и виден при следующем открытии. Раньше он жил
 * только на странице до запуска процесса поставки: закрыли конструктор — файл
 * нужно было прикладывать снова. В следующем периоде отдела сервиса файл ложится
 * в элемент смарта, файлы действующего комплекта в сделке остаются прежними.
 */

/** Как назвать место файла в сообщении о сбое и где его можно убрать руками. */
const PLACE_TEXT: Record<ServicePeriodMode, { into: string; from: string; card: string }> = {
    deal: { into: 'в сделку', from: 'из сделки', card: 'в карточке сделки' },
    smart: { into: 'в следующий период', from: 'из следующего периода', card: 'в карточке элемента смарта' },
};

/** Сколько отчёт ждёт приложенные файлы, которые ещё пишутся в Битрикс. */
const FILES_WAIT_MS = 15_000;

interface FileTarget {
    place: PeriodPlace;
    item: SupplyFormItem;
    field: PBXField;
}

/**
 * Куда пишется файл поля; места (сделки или элемента смарта), поля формы или
 * поля на портале нет — null. В текущем периоде отдела сервиса отчёт не
 * делают: файлы действующего комплекта блок не трогает.
 */
const fileTargetOf = (state: RootState, code: string): FileTarget | null => {
    const place = selectIsCurrentPeriod(state) ? null : selectPeriodPlace(state);
    const item = state.supplyReport.items.find(entry => entry.code === code && entry.type === 'file');
    const field = item ? supplyDealFieldOf(selectPeriodFields(state), item) : null;
    return place && item && field ? { place, item, field } : null;
};

/** Файл, который лежит в поле периода в сторе. */
const storedInPeriod = (state: RootState, field: PBXField): SupplyStoredFile | null =>
    supplyStoredFileOf(selectPeriodValues(state)?.[ufKey(field)]);

/** Значение поля прямо из Битрикса; не прочиталось — undefined. */
const readRaw = async ({ place, field }: FileTarget): Promise<{ raw: unknown } | undefined> => {
    const entity = await readPeriodEntity(place, [field]);
    return entity ? { raw: entity[ufKey(field)] } : undefined;
};

/**
 * Приложенный файл → поле периода (`file`), или файл убирается из него (null).
 * После записи поле перечитывается: Битрикс на неверный файл ошибкой не
 * отвечает и оставляет прежний, а id и ссылки новый файл получает только там.
 * Не прочиталось — undefined: запись прошла, проверить её нечем.
 */
const writeFile = async (
    target: FileTarget,
    file: SupplyFormFile | null,
    known: SupplyStoredFile | null,
): Promise<{ raw: unknown } | undefined> => {
    const { place, field } = target;
    // после прошлой записи поле могло не перечитаться: что убирать, знает только Битрикс
    const stored = file ? known : (known ?? supplyStoredFileOf((await readRaw(target))?.raw));
    if (file) await writePeriodFile(place, field, file);
    else if (stored) await removePeriodFile(place, field, stored.id);
    const fresh = await readRaw(target);
    if (!fresh) return undefined;
    const now = supplyStoredFileOf(fresh.raw);
    if (file && (!now || now.id === stored?.id)) throw new Error('Битрикс не принял файл');
    if (!file && now) throw new Error(`уберите его ${PLACE_TEXT[place.kind].card}`);
    return fresh;
};

const saveFile =
    (code: string): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const target = fileTargetOf(state, code);
        if (!target) return;
        if (state.supplyReport.saving.includes(code)) {
            dispatch(supplyReportActions.fieldResaveQueued(code));
            return;
        }
        const { place, field } = target;
        const file = state.supplyReport.files[code] ?? null;
        const stored = storedInPeriod(state, field);
        const isSamePlace = () => isSamePeriodPlace(getState(), place);

        dispatch(supplyReportActions.fieldSaving(code));
        try {
            const fresh = await writeFile(target, file, stored);
            if (getState().app.dealId !== place.dealId) return;
            if (fresh || !file) dispatch(patchPeriodValues(place.kind, { [ufKey(field)]: fresh?.raw ?? null }));
            // пока файл писался, открыли другой период: его форма об этом файле не знает
            if (!isSamePlace()) return;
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
            if (!isSamePlace()) return;
            const reason = error instanceof Error ? `: ${error.message}` : '';
            console.warn('supply-report: файл не записан в сделку', code, error);
            if (!file && stored && !getState().supplyReport.files[code]) {
                const value = supplyFileValue(stored, getState().supplyReport.draft[code]);
                dispatch(supplyReportActions.setValue({ code, value }));
            }
            const { into, from } = PLACE_TEXT[place.kind];
            const outcome = file ? `не записан ${into}` : `не убран ${from}`;
            dispatch(
                supplyReportActions.fieldSaveFailed({ code, message: `Файл «${target.item.name}» ${outcome}${reason}` }),
            );
        }
        if (getState().supplyReport.resaveQueued.includes(code)) {
            dispatch(supplyReportActions.fieldResaveTaken(code));
            await dispatch(saveFile(code));
        }
    };

/** Записи файлов в полёте: отчёт дожидается их перед уходом страницы. */
const writesInFlight = new Set<Promise<void>>();

/**
 * Файл поля → сделка или смарт периода: приложенный записывается, снятый
 * убирается. Пока поле пишется, новый выбор ждёт: после записи уходит последний.
 * Сбой виден в блоке: приложенный файл остаётся в форме и уйдёт с заявкой как
 * раньше, неубранный возвращается в форму.
 */
export const saveSupplyFile =
    (code: string): AppThunk<Promise<void>> =>
    async dispatch => {
        const write = dispatch(saveFile(code));
        writesInFlight.add(write);
        try {
            await write;
        } finally {
            writesInFlight.delete(write);
        }
    };

/** Дождаться файлов, которые ещё пишутся; зависший Битрикс отчёт не держит. */
export const settleSupplyFiles = (): AppThunk<Promise<void>> => async () => {
    if (!writesInFlight.size) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const limit = new Promise<void>(resolve => {
        timer = setTimeout(resolve, FILES_WAIT_MS);
    });
    await Promise.race([Promise.allSettled([...writesInFlight]), limit]);
    clearTimeout(timer);
};

/** Последний выбор файла каждого поля: большой файл читается дольше маленького. */
const latestPick = new Map<string, File | null>();

/** Файл формы (договор / счёт): в форму и сразу в сделку; null — убрать файл из формы и из сделки. */
export const pickSupplyFile =
    (code: string, file: File | null): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        latestPick.set(code, file);
        let picked: SupplyFormFile | null = null;
        try {
            picked = file ? { filename: file.name, base64: await fileToBase64(file) } : null;
        } catch (error) {
            console.warn('supply-report: файл не прочитан', code, error);
            const name = getState().supplyReport.items.find(item => item.code === code)?.name ?? code;
            const message = `Файл «${name}» не прочитан, выберите его ещё раз`;
            dispatch(supplyReportActions.fieldSaveFailed({ code, message }));
            return;
        }
        // пока файл читался, выбрали другой: действует последний
        if (latestPick.get(code) !== file) return;
        dispatch(supplyReportActions.setFile({ code, file: picked }));
        dispatch(supplyReportActions.touch(code));
        await dispatch(saveSupplyFile(code));
    };

/**
 * Свежие ссылки на файлы периода перед отправкой в процесс поставки: ключ в
 * ссылке живёт около часа, а форма бывает открыта дольше. Приложенное в этой
 * сессии уходит содержимым, для него ссылка не нужна. Битрикс не ответил —
 * остаются прежние ссылки.
 */
export const refreshSupplyFileLinks = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const place = selectPeriodPlace(getState());
    const linked = getState().supplyReport.items.filter(item => supplyFileOfItem(item));
    if (!place || !linked.length) return;
    const entity = await readPeriodEntity(place, selectPeriodFields(getState()) ?? []);
    if (!entity || !isSamePeriodPlace(getState(), place)) return;
    for (const { code } of linked) {
        const target = fileTargetOf(getState(), code);
        // пока значения читались, менеджер приложил другой файл: он уйдёт содержимым
        if (!target || !supplyFileOfItem(target.item)) continue;
        const key = ufKey(target.field);
        dispatch(patchPeriodValues(place.kind, { [key]: entity[key] }));
        const stored = supplyStoredFileOf(entity[key]);
        const value = stored ? supplyFileValue(stored, getState().supplyReport.draft[code]) : null;
        dispatch(supplyReportActions.setValue({ code, value }));
    }
};
