import type { CabinetGuideSection } from '../model';

/**
 * Ключ раздела путеводителя по якорю адреса: `#local-app` или, со ссылкой
 * на заголовок внутри раздела, `#local-app/webhook`. Якоря нет или такого
 * раздела нет — первый раздел; разделов нет — пустая строка.
 */
export const resolveGuideSectionKey = (
    hash: string,
    sections: readonly Pick<CabinetGuideSection, 'key'>[],
): string => {
    const key = hash.replace(/^#/, '').split('/')[0]?.trim() ?? '';
    const known = sections.some(section => section.key === key);
    return known ? key : (sections[0]?.key ?? '');
};

/** Приставка к якорям заголовков раздела: `local-app/`. */
export const guideAnchorPrefix = (sectionKey: string): string =>
    `${sectionKey}/`;

/** id заголовка, к которому прокрутить; ссылка на раздел целиком — `null`. */
export const guideAnchorId = (hash: string): string | null => {
    const id = hash.replace(/^#/, '').trim();
    return /^[^/]+\/[^/]+$/.test(id) ? id : null;
};
