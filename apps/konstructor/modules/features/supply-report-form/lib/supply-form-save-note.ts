import type { ToneBadgeProps } from '@workspace/april-ui/badges';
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
    hasDeal: boolean;
    /** Видимые поля, которые пишутся в сделку */
    dealItems: readonly SupplyFormItem[];
    /** Видимые поля, которые хранятся в сборке сделки */
    draftItems: readonly SupplyFormItem[];
}

/** Подписи в подсказке: у договора и у счёта поле называется одинаково — «Дата и номер». */
const NOTE_LABEL: Readonly<Record<string, string>> = {
    contract_number: '«Дата и номер» договора',
    invoice_number: '«Дата и номер» счёта',
};

const noteLabel = (item: SupplyFormItem): string => NOTE_LABEL[item.code] ?? `«${item.name}»`;

const DEAL_TITLE = 'Поле записывается в сделку Bitrix, как только вы уходите с него; вариант в списке — сразу при выборе.';

const DRAFT_WHEN = 'при сохранении сделки, переходе к документам и формировании отчёта';

/** Фраза про поля, которые хранятся в сборке: одно поле — «хранится», несколько — «хранятся». */
const draftSentence = (items: readonly SupplyFormItem[]): string =>
    items.length === 1
        ? `${noteLabel(items[0]!)} хранится в сборке сделки и сохраняется вместе с ней: ${DRAFT_WHEN}.`
        : `${items.map(noteLabel).join(', ')} хранятся в сборке сделки и сохраняются вместе с ней: ${DRAFT_WHEN}.`;

/**
 * Пометка блока «Поставка». Поля с полем сделки на портале пишутся в сделку
 * сразу, как в блоке «Сделка и поставка»; остальные хранятся в сборке
 * сделки. Без сделки (работа из компании) правленное запишется в сделку,
 * когда её сохранят.
 */
export const supplyFormSaveNote = ({ hasDeal, dealItems, draftItems }: SupplyFormSaveNoteInput): SupplyFormSaveNote => {
    if (!hasDeal) {
        return {
            tone: 'warning',
            text: 'сделки ещё нет, запишется при её создании',
            title: 'Введённое здесь запишется в сделку, когда вы её сохраните: кнопкой «Сохранить сделку» или переходом к документам. До этого значения есть только на экране.',
        };
    }
    if (!dealItems.length) {
        return {
            tone: 'info',
            text: 'сохраняется со сборкой',
            title: `Значения хранятся в сборке сделки и сохраняются вместе с ней: ${DRAFT_WHEN}.`,
        };
    }
    return {
        tone: 'success',
        text: 'сохраняется в сделку сразу',
        title: draftItems.length ? `${DEAL_TITLE} ${draftSentence(draftItems)}` : DEAL_TITLE,
    };
};
