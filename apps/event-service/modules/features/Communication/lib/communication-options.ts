import type {
    COMMUNICATION_INITIATIVE,
    COMMUNICATION_TYPE,
    CommunicationItem,
} from '../type/communications-type';

type CommunicationCode = COMMUNICATION_INITIATIVE | COMMUNICATION_TYPE;

const capitalize = (text: string): string =>
    text.charAt(0).toUpperCase() + text.slice(1);

/** Значения состояния → варианты поля: код и название с большой буквы. */
export const toCommunicationOptions = <T extends CommunicationCode>(
    items: CommunicationItem<T>[],
) => items.map(({ code, name }) => ({ value: code, label: capitalize(name) }));

/** «Исходящий» — первым: чаще всего звонит менеджер. */
export const toInitiativeOptions = (
    items: CommunicationItem<COMMUNICATION_INITIATIVE>[],
) => toCommunicationOptions(items).reverse();
