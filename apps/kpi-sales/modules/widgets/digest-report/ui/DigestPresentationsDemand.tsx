'use client';

import { useDigestPresentationsDemand } from '../hooks/use-digest-presentations-demand';
import { useDigestTab } from '../hooks/use-digest-tab';

/**
 * Без разметки: какая подвкладка открыта — нужны ли презентации сейчас.
 * Живёт с вкладкой «Дайджест», а не с данными: прямая ссылка на
 * «Презентации»/«Продажи» успевает до первого запроса, и он уходит с `now`.
 */
export const DigestPresentationsDemand = () => {
    const { tab } = useDigestTab();
    useDigestPresentationsDemand(tab);
    return null;
};
