import {
    formatEditableUntil,
    isChanged,
    isPartialSave,
    saveBlockReason,
    type SaveBlock,
} from './kpi-record-tags-edit';
import type {
    KpiRecordTagsOptions,
    KpiRecordTagsSaveResult,
} from './kpi-record-tags.types';
import { KPI_TAGS_ROLE_TEXT, KPI_TAGS_TEXT } from './kpi-record-tags-texts';

/** Что нужно окну, чтобы решить, что показать. */
export interface KpiTagsDialogInput {
    view: KpiRecordTagsOptions | null;
    phase: 'loading' | 'ready' | 'saving' | 'saved';
    checked: readonly string[];
    expected: readonly string[];
    result: KpiRecordTagsSaveResult | null;
    isImpersonation: boolean;
}

export interface KpiTagsDialogState {
    block: SaveBlock;
    isBusy: boolean;
    /** Записалось не всё — главная кнопка «Сохранить ещё раз». */
    isPartial: boolean;
    /** Отметки не трогаются: нет права, «Работать как», идёт запрос, повтор. */
    readOnly: boolean;
    /** «Можно изменить до …», «как руководитель» — одной строкой; null — нет. */
    meta: string | null;
    canSave: boolean;
    /**
     * «Сохранить ещё раз» доступна: сервер просил повтор. Шлёт ТОТ ЖЕ
     * запрос и не смотрит, менялись ли отметки.
     */
    canSaveAgain: boolean;
    /** Подсказка выключенной кнопки «Сохранить». */
    saveHint: string | null;
}

/** Состояние окна «Изменить признаки» — чистой функцией. */
export const kpiTagsDialogState = (
    input: KpiTagsDialogInput,
): KpiTagsDialogState => {
    const { view, phase } = input;
    const block = view
        ? saveBlockReason({
              view,
              checked: input.checked,
              isImpersonation: input.isImpersonation,
          })
        : 'readOnly';
    const isBusy = phase === 'loading' || phase === 'saving';
    const isPartial = input.result !== null && isPartialSave(input.result);
    const until = formatEditableUntil(view?.editableUntil ?? null);
    const role = view?.role ? KPI_TAGS_ROLE_TEXT[view.role] : null;
    const meta = view?.editable
        ? [role, until && KPI_TAGS_TEXT.editableUntil(until)]
              .filter(Boolean)
              .join(' ') || null
        : null;
    return {
        block,
        isBusy,
        isPartial,
        readOnly:
            block === 'readOnly' ||
            block === 'impersonation' ||
            isBusy ||
            isPartial ||
            phase === 'saved',
        meta,
        canSaveAgain: isPartial && !isBusy && !input.isImpersonation,
        canSave:
            block === null &&
            !isBusy &&
            phase !== 'saved' &&
            isChanged(input.expected, input.checked),
        saveHint:
            block === 'impersonation'
                ? KPI_TAGS_TEXT.impersonation
                : block === 'sourceRequired'
                  ? KPI_TAGS_TEXT.lastSourceHint
                  : null,
    };
};
