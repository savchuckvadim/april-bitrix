'use client';

import { useCallback, useState } from 'react';
import { PlansByDayHelper } from '../lib/api/plans-by-day-helper';
import {
    planMirrorRunResult,
    type PlanMirrorRunResult,
} from '../lib/plan-mirror.util';
import { plansErrorText } from '../lib/plans-error.util';
import { PLANS_BY_DAY_ERRORS } from '../lib/plans-by-day.texts';
import { usePlansByDayScope } from './use-plans-by-day-scope';

const helper = new PlansByDayHelper();

/**
 * «Записать планы в поля сейчас»: ставит задачу зеркала планов в поля
 * сотрудников (обычно оно пишется само — после правок и ночью). Планы
 * не меняются, поэтому экран не перечитывается.
 */
export const usePlanMirrorRun = () => {
    const scope = usePlansByDayScope();
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<PlanMirrorRunResult | null>(null);

    const run = useCallback(async () => {
        if (!scope) {
            setResult({ tone: 'error', text: PLANS_BY_DAY_ERRORS.session });
            return;
        }
        setBusy(true);
        setResult(null);
        try {
            const { queued } = await helper.runMirror(scope);
            setResult(planMirrorRunResult(queued));
        } catch (reason) {
            setResult({
                tone: 'error',
                text: plansErrorText(reason, PLANS_BY_DAY_ERRORS.mirror),
            });
        } finally {
            setBusy(false);
        }
    }, [scope]);

    return { busy, result, run };
};
