'use client';

import { useCallback, useEffect, useState } from 'react';
import { PlansByDayHelper } from '../lib/api/plans-by-day-helper';
import { createRequestSequence } from '../lib/plan-calendar-load.util';
import {
    commonNormDateError,
    initialCommonNormDraft,
    planCommonNormRequest,
    toggleItem,
    type PlanCommonNormDraft,
    type PlanCommonNormInitial,
} from '../lib/plan-common-norm-form.util';
import {
    loadCommonNormPreview,
    type PlanCommonNormPreviewFetch,
    type PlanCommonNormPreviewStatus,
} from '../lib/plan-common-norm-preview.util';
import { PLANS_BY_DAY_ERRORS } from '../lib/plans-by-day.texts';
import type { PlanCommonNormPreview } from '../model/plans-by-day.types';
import { usePlansByDayRun } from './use-plans-by-day-run';

const helper = new PlansByDayHelper();

const fetchPreview: PlanCommonNormPreviewFetch = (scope, code, validFrom) =>
    helper.previewCommonNorm(scope, code, validFrom);

interface UsePlanCommonNormArgs {
    code: string;
    /** Сегодня портала — «действует с» по умолчанию: 1-е число месяца. */
    today: string;
    /** Значение и срок по умолчанию (подсказка «у всех одинаковая норма»). */
    initial?: PlanCommonNormInitial;
    /** Применили — перечитать список норм. */
    onApplied: () => Promise<void>;
}

/**
 * Форма «Одна норма для всех»: черновик, предпросмотр на выбранную дату
 * (перечитывается при смене даты; ответ на прежнюю дату не пишется;
 * отказ — текстом сервера), отметки «оставить исключением» и «удалить
 * будущую» и применение — своей правкой: «занято» и ошибка у окна свои,
 * в карточку норм не переходят. Неверный черновик или предпросмотр не на
 * ту дату — текст ошибки без запроса.
 */
export const usePlanCommonNorm = ({
    code,
    today,
    initial,
    onApplied,
}: UsePlanCommonNormArgs) => {
    const { scope, busy, error: applyError, setError, run } =
        usePlansByDayRun();
    const [draft, setDraft] = useState<PlanCommonNormDraft>(() =>
        initialCommonNormDraft(today, initial),
    );
    const [keep, setKeep] = useState<number[]>([]);
    const [remove, setRemove] = useState<string[]>([]);
    const [preview, setPreview] = useState<PlanCommonNormPreview | null>(
        null,
    );
    const [previewStatus, setPreviewStatus] =
        useState<PlanCommonNormPreviewStatus>('idle');
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);
    const [formError, setFormError] = useState<string | null>(null);
    const [sequence] = useState(createRequestSequence);

    useEffect(() => {
        void loadCommonNormPreview(
            { scope, code, validFrom: draft.validFrom },
            fetchPreview,
            sequence,
            {
                setPreview,
                setStatus: setPreviewStatus,
                setError: setPreviewError,
            },
        );
    }, [scope, code, draft.validFrom, attempt, sequence]);

    // Закрыли форму — ответ запроса в полёте уже не пишется.
    useEffect(
        () => () => {
            sequence.start();
        },
        [sequence],
    );

    const patch = useCallback(
        (next: Partial<PlanCommonNormDraft>) => {
            setFormError(null);
            setError(null);
            setDraft(current => ({ ...current, ...next }));
        },
        [setError],
    );

    const toggleKeep = useCallback((userId: number) => {
        setKeep(current => toggleItem(current, userId));
    }, []);

    const toggleRemove = useCallback((id: string) => {
        setRemove(current => toggleItem(current, id));
    }, []);

    const retryPreview = useCallback(() => {
        setAttempt(current => current + 1);
    }, []);

    const submit = async (): Promise<boolean> => {
        const parsed = planCommonNormRequest(
            draft,
            code,
            { keep, remove },
            preview,
        );
        if ('error' in parsed) {
            setFormError(parsed.error);
            return false;
        }
        setFormError(null);
        return run({
            action: current => helper.applyCommonNorm(current, parsed.request),
            fallback: PLANS_BY_DAY_ERRORS.save,
            reload: onApplied,
            normsChanged: true,
        });
    };

    return {
        draft,
        keep,
        remove,
        preview,
        previewStatus,
        previewError,
        dateError: commonNormDateError(draft.validFrom),
        error: formError ?? applyError,
        busy,
        patch,
        toggleKeep,
        toggleRemove,
        retryPreview,
        submit,
    };
};
