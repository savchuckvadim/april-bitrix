'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { eventHistoryActions } from '@/modules/entities/EVHistory/model/EVHistorySlice';
import { selectImpersonation } from '@/modules/features/Impersonation/model/selectors';
import {
    fetchKpiRecordTagsOptions,
    saveKpiRecordTags,
} from '../api/kpi-record-tags-helper';
import {
    initialChecked,
    isPartialSave,
    savedHistoryTags,
    toSaveRequest,
    toggleChecked,
} from '../kpi-record-tags-edit';
import { toKpiTagsErrorView, type KpiTagsErrorView } from '../kpi-record-tags-errors';
import {
    KPI_RECORD_LIST,
    type KpiRecordTagsOptions,
    type KpiRecordTagsSaveRequest,
    type KpiRecordTagsSaveResult,
    type KpiRecordTagsTarget,
} from '../kpi-record-tags.types';

/** Шаг окна: читаем, правим, сохраняем, сохранено. */
export type KpiTagsEditPhase = 'loading' | 'ready' | 'saving' | 'saved';

export interface KpiTagsEdit {
    phase: KpiTagsEditPhase;
    view: KpiRecordTagsOptions | null;
    checked: string[];
    /** Отмечено при открытии — expectedTags. */
    expected: string[];
    error: KpiTagsErrorView | null;
    /** Итог последнего сохранения (подсказка, частичная запись). */
    result: KpiRecordTagsSaveResult | null;
    /** Режим «Работать как»: смотреть можно, сохранять — нет. */
    isImpersonation: boolean;
    toggle: (code: string) => void;
    save: () => void;
    /** Повтор того же запроса (после частичной записи или сбоя). */
    saveAgain: () => void;
    /** Перечитать запись (её изменили или чтение упало). */
    reload: () => void;
}

/**
 * Окно «Изменить признаки» строки «ОП История»: варианты с сервера,
 * отметки, сохранение. После сохранения строка истории обновляется сразу.
 */
export const useKpiRecordTagsEdit = (
    historyElementId: number,
    isOpen: boolean,
): KpiTagsEdit => {
    const dispatch = useAppDispatch();
    const domain = useAppSelector(s => s.app.domain);
    const impersonation = useAppSelector(selectImpersonation);
    const appUserId = useAppSelector(s => s.app.bitrix.user?.ID);
    // Сессия портала — у владельца фрейма: под «Работать как» правит он сам.
    const requesterUserId = String(impersonation.realUser?.ID ?? appUserId ?? '');
    const isImpersonation = Boolean(impersonation.target);

    const [phase, setPhase] = useState<KpiTagsEditPhase>('loading');
    const [view, setView] = useState<KpiRecordTagsOptions | null>(null);
    const [checked, setChecked] = useState<string[]>([]);
    const [expected, setExpected] = useState<string[]>([]);
    const [error, setError] = useState<KpiTagsErrorView | null>(null);
    const [result, setResult] = useState<KpiRecordTagsSaveResult | null>(null);
    const [lastRequest, setLastRequest] =
        useState<KpiRecordTagsSaveRequest | null>(null);

    const target: KpiRecordTagsTarget = {
        domain,
        requesterUserId,
        list: KPI_RECORD_LIST.history,
        elementId: historyElementId,
    };
    const targetKey = JSON.stringify(target);

    const reload = useCallback(() => {
        const request = JSON.parse(targetKey) as KpiRecordTagsTarget;
        setPhase('loading');
        setError(null);
        setResult(null);
        setLastRequest(null);
        fetchKpiRecordTagsOptions(request)
            .then(options => {
                const marked = initialChecked(options);
                setView(options);
                setChecked(marked);
                setExpected(marked);
                setPhase('ready');
            })
            .catch((reason: unknown) => {
                setView(null);
                setError(toKpiTagsErrorView(reason));
                setPhase('ready');
            });
    }, [targetKey]);

    useEffect(() => {
        if (isOpen) reload();
    }, [isOpen, reload]);

    const send = (request: KpiRecordTagsSaveRequest) => {
        setPhase('saving');
        setError(null);
        setResult(null);
        setLastRequest(request);
        saveKpiRecordTags(request)
            .then(saved => {
                setResult(saved);
                // Запись KPI уже с этими признаками (ответ 200): следующая
                // ДРУГАЯ правка сверяется с ними. «Сохранить ещё раз» шлёт
                // прежний запрос как есть — сервер его принимает.
                setExpected([...request.tags]);
                const tags = savedHistoryTags(saved, historyElementId);
                if (tags) {
                    dispatch(
                        eventHistoryActions.setRecordTags({
                            id: historyElementId,
                            tags,
                        }),
                    );
                }
                setPhase(isPartialSave(saved) ? 'ready' : 'saved');
            })
            .catch((reason: unknown) => {
                setError(toKpiTagsErrorView(reason));
                setPhase('ready');
            });
    };

    return {
        phase,
        view,
        checked,
        expected,
        error,
        result,
        isImpersonation,
        toggle: code => {
            if (view) setChecked(current => toggleChecked(view, current, code));
        },
        save: () => send(toSaveRequest(target, checked, expected)),
        saveAgain: () => {
            if (lastRequest) send(lastRequest);
        },
        reload,
    };
};
