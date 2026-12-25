import type { CabinetGuideSection } from '../model';

/**
 * Ключ раздела путеводителя по якорю адреса (`#local-app`). Якоря нет или
 * такого раздела нет — первый раздел; разделов нет — пустая строка.
 */
export const resolveGuideSectionKey = (
    hash: string,
    sections: readonly Pick<CabinetGuideSection, 'key'>[],
): string => {
    const key = hash.replace(/^#/, '').trim();
    const known = sections.some(section => section.key === key);
    return known ? key : (sections[0]?.key ?? '');
};
