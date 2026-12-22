export interface RqFromInnOfferInput {
    /** Пакет реквизитов компании загружен. */
    hasBundle: boolean;
    /** Сколько сохранённых реквизитов у компании, всех типов клиента. */
    savedCount: number;
    /** `op_inn` компании как есть; пусто — null. */
    companyInn: string | null;
    /**
     * Есть варианты типа клиента с пресетом реквизита: поле «Тип клиента» у
     * компании на портале и в нём пункты со стандартными кодами.
     */
    hasTypeOptions: boolean;
}

/** Предложение «Создать реквизиты по ИНН»: ИНН компании, только цифры. */
export interface RqFromInnOffer {
    inn: string;
}

/**
 * ИНН из значения `op_inn`: первый фрагмент ровно из 10 или 12 цифр между
 * нецифрами («7707083893/770701001» даёт «7707083893»). Цифры всего значения
 * не склеиваются: ИНН с КПП дали бы 19 цифр. Такого фрагмента нет — null.
 */
export const pickInnFragment = (raw: string | null | undefined): string | null =>
    (raw ?? '').match(/\d+/g)?.find(run => run.length === 10 || run.length === 12) ?? null;

/**
 * Блок «Создать реквизиты по ИНН» нужен, когда у компании нет ни одного
 * реквизита, а в ней записан ИНН. Без вариантов типа клиента тип не уточнить:
 * тогда остаётся обычное создание реквизита.
 */
export const resolveRqFromInnOffer = (input: RqFromInnOfferInput): RqFromInnOffer | null => {
    if (!input.hasBundle || input.savedCount > 0 || !input.hasTypeOptions) return null;
    const inn = pickInnFragment(input.companyInn);
    return inn ? { inn } : null;
};

const OFFER_NOTE_LOOKUP = 'Данные организации или ИП подтянутся из реестра, тип клиента уточним перед созданием.';
const OFFER_NOTE_MANUAL = 'Уточним тип клиента и откроем новый реквизит с этим ИНН.';

/** Подпись блока: про реестр — только когда поиск на портале включён. */
export const rqFromInnOfferNote = (lookupEnabled: boolean): string =>
    lookupEnabled ? OFFER_NOTE_LOOKUP : OFFER_NOTE_MANUAL;
