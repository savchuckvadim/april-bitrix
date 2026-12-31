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

const DEAL_TITLE = `Поле записывается в сделку Bitrix, ${SAVE_WHEN}.`;

/** Фраза про поля, которые хранятся в сборке: одно поле — «хранится», несколько — «хранятся». */
const draftSentence = (items: readonly SupplyFormItem[]): string =>
    `${items.map(noteLabel).join(', ')} ${items.length === 1 ? 'хранится' : 'хранятся'} в сборке сделки и записывается в неё тогда же.`;

/** Фраза про файлы без поля сделки: конструктор закрыли — файл нужно приложить снова. */
const sessionSentence = (items: readonly SupplyFormItem[]): string =>
    `${items.map(noteLabel).join(', ')}: файл не сохраняется, приложите его перед формированием отчёта.`;

/**
 * Пометка блока «Поставка». Поля с полем сделки на портале пишутся в сделку
 * сразу, как в блоке «Сделка и поставка»; остальные тогда же уходят в сборку
 * сделки. Без сделки (работа из компании) правленное запишется в сделку,
 * когда её сохранят.
 */
export const supplyFormSaveNote = ({
    hasDeal,
    dealItems,
    draftItems,
    sessionItems,
}: SupplyFormSaveNoteInput): SupplyFormSaveNote => {
    if (!hasDeal) {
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
        text: 'сохраняется в сделку сразу',
        title: [DEAL_TITLE, ...draft, ...session].join(' '),
    };
};
