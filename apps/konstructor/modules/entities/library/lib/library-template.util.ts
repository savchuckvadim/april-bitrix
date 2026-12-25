import type { RootState } from '@/modules/app/model/store';

/** Что нужно от стора, чтобы назвать Word-шаблон заготовки. */
export type LibraryTemplateState = Pick<RootState, 'snapshot' | 'offerTemplateWord'>;

/**
 * Word-шаблон КП для заготовки «Избранного» — тот, что уходит в КП
 * (selectedTemplate), в том числе подставленный по умолчанию. Слепок
 * (snapshot.templateId) может отстать: «Создать» в магазине шаблонов меняет
 * только currentTemplate, шаблон из слепка могли удалить. Поэтому слепок —
 * только запасной вариант, пока список шаблонов не загружен (заготовку
 * сохраняют с «Цен», на экран КП не заходя). Шаблона нет — null.
 */
export const libraryTemplateIdOf = (state: LibraryTemplateState): number | null => {
    const word = state.offerTemplateWord;
    if (!word.isInitialized) return state.snapshot.templateId || null;
    const id = Number(word.selectedTemplate?.id);
    return Number.isFinite(id) && id > 0 ? id : null;
};
