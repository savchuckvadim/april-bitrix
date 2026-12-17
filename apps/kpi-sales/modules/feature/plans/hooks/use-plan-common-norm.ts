'use client';

import { useCallback, useEffect, useState } from 'react';
import { PlansByDayHelper } from '../lib/api/plans-by-day-helper';
import { createRequestSequence } from '../lib/plan-calendar-load.util';
import {
    initialCommonNormDraft,
    planCommonNormRequest,
    toggleKeep,
    type PlanCommonNormDraft,
} from '../lib/plan-common-norm-form.util';
import {
    loadCommonNormPreview,
    type PlanCommonNormPreviewFetch,
    type PlanCommonNormPreviewStatus,
} from '../lib/plan-common-norm-preview.util';
import type {
    PlanCommonNormPreview,
    PlanCommonNormRequest,
} from '../model/plans-by-day.types';
import { usePlansByDayScope } from './use-plans-by-day-scope';

const helper = new PlansByDayHelper();

const fetchPreview: PlanCommonNormPreviewFetch = (scope, code, validFrom) =>
    helper.previewCommonNorm(scope, code, validFrom);

interface UsePlanCommonNormArgs {
    code: string;
    /** Сегодня портала — «действует с» по умолчанию: 1-е число месяца. */
    today: string;
    /** Применить; true — сервер принял. */
    onApply: (request: PlanCommonNormRequest) => Promise<boolean>;
}

/**
 * Форма «Одна норма для всех»: черновик, предпросмотр «кого заменит» на
 * выбранную дату (перечитывается при смене даты; ответ на прежнюю дату не
 * пишется), отметки «оставить исключением» и применение. Неверный
 * черновик или предпросмотр не на ту дату — текст ошибки без запроса.
 */
export const usePlanCommonNorm = ({
    code,
    today,
    onApply,
}: UsePlanCommonNormArgs) => {
    const scope = usePlansByDayScope();
    const [draft, setDraft] = useState<PlanCommonNormDraft>(() =>
        initialCommonNormDraft(today),
    );
    const [keep, setKeep] = useState<number[]>([]);
    const [preview, setPreview] = useState<PlanCommonNormPreview | null>(
        null,
    );
    const [previewStatus, setPreviewStatus] =
        useState<PlanCommonNormPreviewStatus>('idle');
    const [attempt, setAttempt] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [sequence] = useState(createRequestSequence);

    useEffect(() => {
        void loadCommonNormPreview(
            { scope, code, validFrom: draft.validFrom },
            fetchPreview,
            sequence,
            { setPreview, setStatus: setPreviewStatus },
        );
    }, [scope, code, draft.validFrom, attempt, sequence]);

    // Закрыли форму — ответ запроса в полёте уже не пишется.
    useEffect(
        () => () => {
            sequence.start();
        },
        [sequence],
    );

    const patch = useCallback((next: Partial<PlanCommonNormDraft>) => {
        setError(null);
        setDraft(current => ({ ...current, ...next }));
    }, []);

    const toggle = useCallback((userId: number) => {
        setKeep(current => toggleKeep(current, userId));
    }, []);

    const retryPreview = useCallback(() => {
        setAttempt(current => current + 1);
    }, []);

    const submit = async (): Promise<boolean> => {
        const parsed = planCommonNormRequest(draft, code, keep, preview);
        if ('error' in parsed) {
            setError(parsed.error);
            return false;
        }
        setError(null);
        return onApply(parsed.request);
    };

    return {
        draft,
        keep,
        preview,
        previewStatus,
        error,
        patch,
        toggle,
        retryPreview,
        submit,
    };
};
