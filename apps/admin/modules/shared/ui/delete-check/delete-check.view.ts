import type { DeletionCheck, DeletionItem } from './delete-check.types';

/** «Сделки — 3», «Звонки — больше 100». */
export const deletionItemLine = ({ title, count, more }: DeletionItem): string =>
    `${title} — ${more ? 'больше ' : ''}${count}`;

export const isDeletionBlocked = (check: DeletionCheck): boolean =>
    !check.canDelete || check.blockers.length > 0;

/** Кнопка удаления: ничего не мешает и введено ровно то же название. */
export const canConfirmDeletion = (
    check: DeletionCheck,
    confirmation: string,
): boolean => !isDeletionBlocked(check) && confirmation === check.title;
