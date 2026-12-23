import { createSlice, current, PayloadAction } from '@reduxjs/toolkit';
import type { DigestReport } from './index';
import { DIGEST_PRESENTATIONS_SECTION_STATUS } from './digest-presentations-mode.types';
import { shiftIsoDay, todayIso } from '../lib/digest-period.util';
import { isOlderDigest, mergeDigestPartial } from '../lib/digest-sections.util';

/**
 * partial — часть дайджеста показана (основа, иногда задачи), остальное
 * ещё считается: опрос и WS продолжают ждать итог.
 */
export type DigestStatus = 'idle' | 'loading' | 'queued' | 'partial' | 'ready' | 'error';

export interface DigestState {
    /** День дайджеста, YYYY-MM-DD (по умолчанию сегодня). */
    date: string;
    status: DigestStatus;
    data: DigestReport | null;
    /** `day|{date}|{date}|{sortedUserIds}` — что загружено/грузится. */
    requestKey: string | null;
    error: string | null;
    /** Сотрудник в фокусе (таймлайн/лента/сравнение); null — вся выборка. */
    focusUserId: number | null;
    /**
     * Открыта подвкладка «Презентации» или «Продажи»: их данные нужны
     * сейчас — запросы дайджеста уходят с `presentations: now`.
     */
    presentationsOpen: boolean;
    /**
     * Дни (YYYY-MM-DD), для которых подвкладка презентаций уже открывалась:
     * их запросы (и автообновление) — тоже с `now`, хоть открыта другая.
     */
    presentationsDays: string[];
}

const initialState: DigestState = {
    date: todayIso(),
    status: 'idle',
    data: null,
    requestKey: null,
    error: null,
    focusUserId: null,
    presentationsOpen: false,
    presentationsDays: [],
};

interface ArrivedPayload {
    requestKey: string;
    data: DigestReport;
}

interface FailedPayload {
    requestKey?: string;
    message: string;
}

const digestSlice = createSlice({
    name: 'digest',
    initialState,
    reducers: {
        setDate: (state: DigestState, action: PayloadAction<string>) => {
            state.date = action.payload;
        },
        shiftDay: (state: DigestState, action: PayloadAction<number>) => {
            state.date = shiftIsoDay(state.date, action.payload);
        },
        setFocusUser: (state: DigestState, action: PayloadAction<number | null>) => {
            state.focusUserId =
                state.focusUserId === action.payload ? null : action.payload;
        },
        pending: (state: DigestState, action: PayloadAction<{ requestKey: string }>) => {
            // Смена дня/выборки — старые данные под стеклом вводили бы в
            // заблуждение; тот же ключ (ретрай/forceRefresh) — оставляем.
            if (state.requestKey !== action.payload.requestKey) {
                state.data = null;
            }
            state.status = 'loading';
            state.requestKey = action.payload.requestKey;
            state.error = null;
        },
        queued: (state: DigestState, action: PayloadAction<{ requestKey: string }>) => {
            if (state.requestKey !== action.payload.requestKey) return;
            // Часть уже показана (WS успел раньше ответа POST) — ждём дальше
            // в partial: «queued» спрятал бы, что разделы догружаются.
            if (state.status === 'partial') return;
            state.status = 'queued';
            state.error = null;
        },
        /**
         * Промежуточный ответ: показать, что готово, и ждать итог. Тот же
         * ключ с данными на экране — слияние: готовые разделы не прячутся,
         * пока их не заменят новые (mergeDigestPartial). Опоздавший ответ
         * старше показанного — не откатывает экран.
         */
        partialArrived: (state: DigestState, action: PayloadAction<ArrivedPayload>) => {
            if (state.requestKey !== action.payload.requestKey) return;
            const shown = state.data ? current(state.data) : null;
            if (isOlderDigest(action.payload.data, shown)) return;
            state.status = 'partial';
            state.data = mergeDigestPartial(shown, action.payload.data);
            state.error = null;
        },
        arrived: (state: DigestState, action: PayloadAction<ArrivedPayload>) => {
            if (state.requestKey !== action.payload.requestKey) return;
            state.status = 'ready';
            state.data = action.payload.data;
            state.error = null;
        },
        /**
         * Цифры прошлого раза из браузера (feature/report-snapshot) для дня,
         * который сейчас считается: видны, пока идёт свежий расчёт. Статус не
         * меняется — опрос и «обновляем…» продолжаются, свежий ответ (arrived)
         * молча их заменит. Ключ уже другой или данные есть — ничего.
         */
        showSnapshot: (
            state: DigestState,
            action: PayloadAction<ArrivedPayload>,
        ) => {
            if (state.requestKey !== action.payload.requestKey || state.data) {
                return;
            }
            state.data = action.payload.data;
        },
        /**
         * Убрать цифры снимка дня (вход в «Смотреть как…»): статус расчёта не
         * меняется — идёт расчёт, будет ожидание; упал — ошибка без данных.
         * Ключ уже другой — ничего.
         */
        dropSnapshot: (
            state: DigestState,
            action: PayloadAction<{ requestKey: string }>,
        ) => {
            if (state.requestKey !== action.payload.requestKey) return;
            state.data = null;
        },
        failed: (state: DigestState, action: PayloadAction<FailedPayload>) => {
            if (
                action.payload.requestKey &&
                state.requestKey !== action.payload.requestKey
            ) {
                return;
            }
            state.status = 'error';
            state.error = action.payload.message;
        },
        /**
         * Подвкладка «Презентации»/«Продажи» открыта или закрыта. Открыта —
         * день запоминается: его автообновление тоже с `now`.
         */
        presentationsTabChanged: (state: DigestState, action: PayloadAction<boolean>) => {
            state.presentationsOpen = action.payload;
            if (action.payload && !state.presentationsDays.includes(state.date)) {
                state.presentationsDays.push(state.date);
            }
        },
        /**
         * Ушёл запрос с `now`, а на экране презентации отложены (по
         * требованию не считались): раздел — «загружается», пока не придёт
         * ответ. Запрос не в работе (итог, ошибка) — теперь в работе.
         */
        presentationsRequested: (
            state: DigestState,
            action: PayloadAction<{ requestKey: string }>,
        ) => {
            const sections = state.data?.sections;
            if (state.requestKey !== action.payload.requestKey || !sections) return;
            if (sections.presentations !== DIGEST_PRESENTATIONS_SECTION_STATUS.deferred) return;
            sections.presentations = DIGEST_PRESENTATIONS_SECTION_STATUS.pending;
            if (state.status === 'ready' || state.status === 'error') {
                state.status = 'partial';
                state.error = null;
            }
        },
    },
});

export const digestReducer = digestSlice.reducer;
export const digestActions = digestSlice.actions;
