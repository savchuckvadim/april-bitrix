'use client';

import { useCallback, useState } from 'react';
import {
    initialNormDraft,
    planNormAddedText,
    planNormRequest,
    type PlanNormFormDraft,
} from '../lib/plan-norm-form.util';
import { effectiveNormRecipients } from '../lib/plan-norm-recipients.util';
import type { PlanNormAddRequest } from '../model/plans-by-day.types';

interface UsePlanNormFormArgs {
    indicators: readonly { code: string }[];
    /** Можно задавать норму «для всех». */
    allowCommon: boolean;
    /** Сегодня портала — «действует с» по умолчанию. */
    today: string;
    /** Отправить норму; true — сервер принял. */
    onAdd: (norm: PlanNormAddRequest) => Promise<boolean>;
}

/**
 * Состояние формы новой нормы: черновик, ошибка проверки до запроса и итог
 * добавления («Норма добавлена 5 сотрудникам.»). Неверный черновик на
 * сервер не уходит. Принятая норма очищает значение; показатель, «кому» и
 * дата остаются — следующую норму тем же сотрудникам задать в пару кликов.
 * Любая правка черновика убирает прежний итог. Без права на норму «для
 * всех» черновик всегда в выборе сотрудников (право могло прийти позже).
 */
export const usePlanNormForm = ({
    indicators,
    allowCommon,
    today,
    onAdd,
}: UsePlanNormFormArgs) => {
    const [typed, setDraft] = useState<PlanNormFormDraft>(() =>
        initialNormDraft(indicators, allowCommon, today),
    );
    const draft: PlanNormFormDraft = {
        ...typed,
        recipients: effectiveNormRecipients(typed.recipients, allowCommon),
    };
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const patch = useCallback((next: Partial<PlanNormFormDraft>) => {
        setNotice(null);
        setDraft(current => ({ ...current, ...next }));
    }, []);

    const submit = async () => {
        const parsed = planNormRequest(
            { ...draft, code: draft.code || (indicators[0]?.code ?? '') },
            allowCommon,
        );
        setNotice(null);
        if ('error' in parsed) {
            setError(parsed.error);
            return;
        }
        setError(null);
        if (await onAdd(parsed.request)) {
            setDraft(current => ({ ...current, value: '' }));
            setNotice(planNormAddedText(parsed.request));
        }
    };

    return { draft, error, notice, patch, submit };
};
