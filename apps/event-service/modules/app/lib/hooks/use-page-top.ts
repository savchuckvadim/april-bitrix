'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { Bitrix } from '@workspace/bitrix';

/**
 * Новая страница открывается сверху. Прокручен бывает контейнер каркаса, а во
 * вкладке задачи — сама страница портала: без этого «Отчёт отправлен» после
 * длинной формы остался бы выше окна. Возвращает ref для контейнера.
 */
export const usePageTop = (isSelfSized: boolean) => {
    const pathname = usePathname();
    const shownPath = useRef(pathname);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (shownPath.current === pathname) return;
        shownPath.current = pathname;

        scrollRef.current?.scrollTo(0, 0);
        if (isSelfSized) {
            // Не прокрутилось — не беда: страница открыта, только не сверху.
            Bitrix.getService()
                .api.scrollParentTo(0)
                ?.catch((): null => null);
        }
    }, [pathname, isSelfSized]);

    return scrollRef;
};
