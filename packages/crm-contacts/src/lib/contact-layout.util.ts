/** До скольких контактов их показывают карточками; больше — таблицей. */
export const CONTACT_CARDS_LIMIT = 5;

export type ContactsLayout = 'cards' | 'table';

/**
 * Как показать список: пять контактов и меньше помещаются карточками, больше
 * карточки превращаются в бесконечную ленту, и сравнивать людей удобнее в
 * таблице с правкой на месте.
 */
export const pickContactsLayout = (
    count: number,
    limit: number = CONTACT_CARDS_LIMIT,
): ContactsLayout => (count > limit ? 'table' : 'cards');
