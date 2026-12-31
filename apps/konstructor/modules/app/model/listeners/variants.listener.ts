import { isAnyOf, type ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import { snapshotActions } from '@/modules/entities/snapshot';
import {
    complectVariantActions,
    ensureFirstVariant,
    isFinalVariantStage,
    selectVariantStageOf,
    syncOpenComplectVariant,
} from '@/modules/entities/complect-variant';
import { serviceOfferActions } from '@/modules/entities/service-offer/model/ServiceOfferSlice';
import type { AppDispatch, RootState } from '../store';

/** Типизированная регистрация: без `as unknown as` на каждом слушателе. */
const typed = (listenerMiddleware: ListenerMiddlewareInstance) =>
    listenerMiddleware.startListening.withTypes<RootState, AppDispatch>();

/** Слушатели вариантов комплекта: запись открытого варианта, автосоздание, закрытый автооткрытый вариант. */
export function setupVariantListeners(listenerMiddleware: ListenerMiddlewareInstance) {
    setupOpenVariantSyncListener(listenerMiddleware);
    setupFirstVariantListener(listenerMiddleware);
    setupAutoOpenedVariantClosedListener(listenerMiddleware);
}

/**
 * Слепок сделки сохранён → при открытом варианте комплекта то же состояние
 * уходит и в вариант. В оба места намеренно: вариант получает правки без
 * отдельной кнопки, а слепок сделки остаётся актуальным для перезагрузки —
 * даже если смарт вариантов с портала снимут.
 *
 * Цикла нет: syncOpenComplectVariant записывает вариант и завершается, saveSnapshot
 * он не вызывает, поэтому за ним saveDone не следует. Открытие и создание
 * варианта зовут saveSnapshot сами — слушатель в ответ делает одну запись
 * варианта тем же состоянием.
 */
function setupOpenVariantSyncListener(
    listenerMiddleware: ListenerMiddlewareInstance,
) {
    typed(listenerMiddleware)({
        actionCreator: snapshotActions.saveDone,
        effect: async (action, listenerApi) => {
            // форма «Выставить счёт» пишет вариант сама и ждёт запись: вторая запись не нужна
            if (action.payload?.variantsWrittenByCaller) return;
            if (await listenerApi.dispatch(syncOpenComplectVariant())) return;
            // экран вариантов может быть закрыт: о сбое говорит тост, повторит запись следующее сохранение
            const reason = listenerApi.getState().complectVariant.error ?? 'причина неизвестна';
            listenerApi.dispatch(
                complectVariantActions.notify({ kind: 'error', text: `Правки не записаны в вариант: ${reason}` }),
            );
        },
    });
}

/**
 * Слепок сделки сохранён, а у сборки нет варианта → вариант создаётся сам:
 * первый у сделки (в том числе старой, без вариантов) либо новый после кнопки
 * «Новый вариант». Условия и защита от двойного создания — в ensureFirstVariant;
 * без смарта вариантов, сделки или главной строки он ничего не делает.
 * Регистрируется после слушателя записи открытого варианта: пока вариантов нет,
 * тот выходит сразу, а созданный вариант получает свою запись от следующего saveDone.
 */
function setupFirstVariantListener(
    listenerMiddleware: ListenerMiddlewareInstance,
) {
    typed(listenerMiddleware)({
        actionCreator: snapshotActions.saveDone,
        effect: (action, listenerApi) => {
            // Идёт документный прогон: вариант заведён в его начале
            // (runDocumentToDeal ждёт ensureFirstVariant), второй попытки не нужно.
            if (listenerApi.getState().app.busy) return;
            // сборка не менялась (сохранён черновик документа) или вариант ведёт форма счёта
            if (action.payload?.variantsWrittenByCaller) return;
            void listenerApi.dispatch(ensureFirstVariant());
        },
    });

    // Сделка создана из компании: слепок записан, пока список вариантов ещё не
    // был загружен (saveDone пришёл раньше). Список пришёл, а сохранение в этой
    // сессии уже было — вариант заводится сейчас. На обычном старте
    // saveStatus 'idle', запросов не добавляется.
    typed(listenerMiddleware)({
        actionCreator: complectVariantActions.loaded,
        effect: (_action, listenerApi) => {
            const state = listenerApi.getState();
            if (state.snapshot.saveStatus !== 'saved' || state.app.busy) return;
            void listenerApi.dispatch(ensureFirstVariant());
        },
    });
}

/**
 * Вариант, который вход открыл сам, оказался закрытым (стадии из Битрикса
 * пришли позже): указатель снимается, сборка остаётся, менеджер видит тост и
 * выбирает вариант кнопкой «Варианты». Вариант, открытый менеджером явно, не
 * трогается: признак автооткрытия снимает любое явное действие. Стадии могли
 * прийти, пока был открыт следующий период отдела сервиса: проверка повторяется
 * по возвращении.
 */
function setupAutoOpenedVariantClosedListener(
    listenerMiddleware: ListenerMiddlewareInstance,
) {
    typed(listenerMiddleware)({
        matcher: isAnyOf(
            complectVariantActions.itemsLoaded,
            complectVariantActions.autoOpenVariant,
            serviceOfferActions.periodOpened,
        ),
        effect: (_action, listenerApi) => {
            const state = listenerApi.getState();
            const { autoOpenedVariantSmartId, openVariantSmartId, itemsStatus, items } =
                state.complectVariant;
            if (
                autoOpenedVariantSmartId === null ||
                autoOpenedVariantSmartId !== openVariantSmartId ||
                itemsStatus !== 'ready'
            ) {
                return;
            }
            if (!isFinalVariantStage(selectVariantStageOf(state)(openVariantSmartId))) return;
            const title =
                items.find(item => item.id === openVariantSmartId)?.title ||
                `Вариант ${openVariantSmartId}`;
            listenerApi.dispatch(complectVariantActions.autoCloseVariant(title));
        },
    });
}
