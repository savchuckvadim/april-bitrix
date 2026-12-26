'use client';

import { useCallback, useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { CONNECTION_STEP_PARAM } from '../../consts/step-param.const';
import type { ConnectionStepView } from '../view/connection-flow.view';
import { currentStepCode, stepHref } from '../view/connection-wizard.view';

/**
 * Открытый шаг живёт в адресе (`?step=`). Без него открывается тот, с
 * которого продолжить, — и сразу записывается в адрес: иначе после удачного
 * действия шаг стал бы «сделан» и мастер сам перескочил бы на следующий,
 * унеся с экрана результат (например, ссылку на пароль владельца).
 *
 * ready — сводка загружена; до этого выбирать шаг по умолчанию рано.
 */
export const useConnectionStep = (
    steps: readonly ConnectionStepView[],
    ready: boolean,
) => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const search = searchParams.toString();
    const fromUrl = searchParams.get(CONNECTION_STEP_PARAM);
    const code = currentStepCode(steps, fromUrl);

    useEffect(() => {
        if (!ready || code === null || code === fromUrl) return;
        router.replace(stepHref(pathname, search, code), { scroll: false });
    }, [ready, code, fromUrl, pathname, search, router]);

    const open = useCallback(
        (next: string) =>
            router.push(stepHref(pathname, search, next), { scroll: false }),
        [router, pathname, search],
    );

    return { code, open };
};
