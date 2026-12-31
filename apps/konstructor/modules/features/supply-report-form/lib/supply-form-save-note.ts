import type { ToneBadgeProps } from '@workspace/april-ui/badges';
import type { PeriodStore } from '@/modules/entities/service-offer';
import type { SupplyFormItem } from '@/modules/entities/supply-report-document';

type SaveNoteTone = NonNullable<ToneBadgeProps['tone']>;

/** Пометка в шапке блока «Поставка»: где сохраняются значения формы. */
export interface SupplyFormSaveNote {
    tone: SaveNoteTone;
    text: string;
    /** Подсказка по наведению: как именно сохраняется значение */
    title: string;
}

export interface SupplyFormSaveNoteInput {
    /** Где остаётся введённое: сделка, следующий период отдела сервиса или пока нигде */
    store: PeriodStore;
    /** Видимые поля, которые пишутся в сделку */
    dealItems: readonly SupplyFormItem[];
    /** Видимые поля, которые хранятся в сборке сделки */
    draftItems: readonly SupplyFormItem[];
    /** Видимые файлы, для которых поля сделки нет: до отправки они только на экране */
    sessionItems: readonly SupplyFormItem[];
}

/** Подписи в подсказке: у договора и у счёта поле называется одинаково — «Дата и номер». */
const NOTE_LABEL: Readonly<Record<string, string>> = {
    contract_number: '«Дата и номер» договора',
    invoice_number: '«Дата и номер» счёта',
};

const noteLabel = (item: SupplyFormItem): string => NOTE_LABEL[item.code] ?? `«${item.name}»`;

const SAVE_WHEN = 'как только вы уходите с него; вариант в списке и файл — сразу при выборе';

/** Куда пишутся поля блока, когда писать есть куда. */
const STORE_NOTE: Readonly<Record<'deal' | 'next-period', { text: string; title: string }>> = {
    deal: {
        text: 'сохраняется в сделку сразу',
        title: `Поле записывается в сделку Bitrix, ${SAVE_WHEN}.`,
    },
    'next-period': {
        text: 'сохраняется в следующий период сразу',
        title: `Поле записывается в следующий период, ${SAVE_WHEN}. Поля и файлы действующего комплекта не меняются.`,
    },
};

/** Фраза про поля, которые хранятся в сборке: одно поле — «хранится», несколько — «хранятся». */
const draftSentence = (items: readonly SupplyFormItem[]): string =>
    `${items.map(noteLabel).join(', ')} ${items.length === 1 ? 'хранится' : 'хранятся'} в сборке сделки и записывается в неё тогда же.`;

/** Фраза про файлы без поля сделки: конструктор закрыли — файл нужно приложить снова. */
const sessionSentence = (items: readonly SupplyFormItem[]): string =>
    `${items.map(noteLabel).join(', ')}: файл не сохраняется, приложите его перед формированием отчёта.`;

/**
 * Пометка блока «Поставка». Поля с полем сделки на портале пишутся в сделку
 * сразу, как в блоке «Сделка и поставка»; остальные тогда же уходят в сборку
 * сделки. В следующем периоде отдела сервиса вместо сделки — его элемент смарта.
 * Без сделки (работа из компании) или без этого элемента правленное запишется,
 * когда их сохранят.
 */
export const supplyFormSaveNote = ({
    store,
    dealItems,
    draftItems,
    sessionItems,
}: SupplyFormSaveNoteInput): SupplyFormSaveNote => {
    if (store === 'next-period-unsaved') {
        return {
            tone: 'warning',
            text: 'следующий период ещё не сохранён',
            title: 'Введённое здесь запишется, когда следующий период сохранится: кнопкой «Сохранить сделку» на «Ценах» или при формировании отчёта. До этого значения есть только на экране.',
        };
    }
    if (store === 'no-deal') {
        return {
            tone: 'warning',
            text: 'сделки ещё нет, запишется при её создании',
            title: 'Введённое здесь запишется в сделку, когда вы её сохраните: кнопкой «Сохранить сделку» или переходом к документам. До этого значения есть только на экране.',
        };
    }
    const session = sessionItems.length ? [sessionSentence(sessionItems)] : [];
    if (!dealItems.length) {
        return {
            tone: 'info',
            text: 'сохраняется в сборке сделки',
            title: [`Поле записывается в сборку сделки, ${SAVE_WHEN}.`, ...session].join(' '),
        };
    }
    const draft = draftItems.length ? [draftSentence(draftItems)] : [];
    return {
        tone: 'success',
        text: STORE_NOTE[store].text,
        title: [STORE_NOTE[store].title, ...draft, ...session].join(' '),
    };
};
