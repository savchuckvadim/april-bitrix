import { digitsOf } from '@/modules/shared/lib/inn-validate.util';

export interface RqFromInnOfferInput {
    /** Пакет реквизитов компании загружен. */
    hasBundle: boolean;
    /** Сколько сохранённых реквизитов у компании, всех типов клиента. */
    savedCount: number;
    /** `op_inn` компании; пусто — null. */
    companyInn: string | null;
    /** Поле «Тип клиента» есть у компании на портале: выбранный тип есть куда записать. */
    hasTypeField: boolean;
}

/** Предложение «Создать реквизиты по ИНН»: ИНН компании, как он записан. */
export interface RqFromInnOffer {
    inn: string;
}

/**
 * Блок «Создать реквизиты по ИНН» нужен, когда у компании нет ни одного
 * реквизита, а ИНН в ней записан. Без поля «Тип клиента» тип не уточнить:
 * тогда остаётся обычное создание реквизита.
 */
export const resolveRqFromInnOffer = (input: RqFromInnOfferInput): RqFromInnOffer | null => {
    const inn = (input.companyInn ?? '').trim();
    if (!input.hasBundle || input.savedCount > 0 || !input.hasTypeField) return null;
    return digitsOf(inn) ? { inn } : null;
};
