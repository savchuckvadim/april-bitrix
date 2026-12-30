import type { EV_CONTACT_PROP } from './event-contact-type';

/** Список контактов компании: ещё грузится, готов или не загрузился. */
export type ContactsStatus = 'loading' | 'ready' | 'failed';

export type NewContactProp = Exclude<EV_CONTACT_PROP, EV_CONTACT_PROP.ID>;

/** Введённое в окне нового контакта. */
export type NewContactFields = Record<NewContactProp, string>;
