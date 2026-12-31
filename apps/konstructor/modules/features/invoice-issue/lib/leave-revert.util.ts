import { isSameBuild, type BuildLike } from '@/modules/entities/complect-variant';

/** Сборка на экране и чья она: варианта (id элемента), начатого нового (`new`) или самой сделки (null). */
export interface OwnedBuild extends BuildLike {
    owner: string | null;
}

export const buildOwnerOf = ({
    openVariantSmartId,
    isNewVariantPending,
}: {
    openVariantSmartId: number | null;
    isNewVariantPending: boolean;
}): string | null => {
    if (isNewVariantPending) return 'new';
    return openVariantSmartId === null ? null : String(openVariantSmartId);
};

/**
 * Уход с формы без счёта возвращает правки к сборке на открытии. Возвращать
 * нечего, если правок нет или, пока счёт выставлялся, открыли другой вариант:
 * на экране уже его сборка.
 */
export const needsRevertOnLeave = (base: OwnedBuild, live: OwnedBuild): boolean => {
    const isOtherOpened = live.owner !== null && live.owner !== base.owner;
    return !isOtherOpened && !isSameBuild(base, live);
};
