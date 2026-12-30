import {
    contractCostOf,
    mergeContractTermPlans,
    type ContractTermPlan,
    type ContractTermPlans,
} from '@/modules/entities/contract-document';
import { formatRub } from '@/modules/shared/lib/money';

/**
 * Содержание окна подтверждения договора: чистые функции от планов срока
 * (entities/contract-document). Окно только рисует то, что здесь собрано.
 */

/** Вес строки в окне: главный итог, пояснение, предупреждение. */
export type ContractConfirmTone = 'main' | 'note' | 'warning';

export interface ContractConfirmLine {
    text: string;
    tone: ContractConfirmTone;
}

/** Описание одного договора в окне. */
export interface ContractConfirmSectionView {
    key: string;
    /** Название варианта комплекта; у одного договора заголовка нет */
    title: string | null;
    lines: ContractConfirmLine[];
}

/** Поля, которые менеджер правит в последний момент. */
export interface ContractConfirmFieldsView {
    start: string;
    end: string;
    /** Поле формы «Количество месяцев действия договора»; null — в форме его нет */
    months: string | null;
}

export interface ContractConfirmView {
    sections: ContractConfirmSectionView[];
    /** Поля срока: есть у бюджетных договоров услуг */
    fields: ContractConfirmFieldsView | null;
    /** Формировать можно: у каждого договора определён срок, у общего он один на все варианты */
    canConfirm: boolean;
}

export type ContractConfirmScope = 'single' | 'common' | 'all' | 'unit';

/**
 * Что подтверждается: договор по открытой сборке, общий договор на все
 * варианты, все договоры вариантов или договор одного варианта.
 */
export interface ContractConfirmTarget {
    scope: ContractConfirmScope;
    /** Ключ договорной единицы, когда scope = unit */
    unitKey?: string;
}

/** Договор в окне: ключ, название варианта и план срока (null — договор собрать нельзя). */
export interface ContractConfirmEntry {
    key: string;
    title: string | null;
    plan: ContractTermPlan | null;
}

const SINGLE_KEY = 'single';
const COMMON_KEY = 'common';

/** Договоры окна по цели подтверждения. */
export const confirmEntriesOf = (plans: ContractTermPlans, target: ContractConfirmTarget): ContractConfirmEntry[] => {
    if (target.scope === 'single') return [{ key: SINGLE_KEY, title: null, plan: plans.single }];
    const units = target.scope === 'unit' ? plans.units.filter(unit => unit.key === target.unitKey) : plans.units;
    return units.map(unit => ({ key: unit.key, title: unit.title, plan: unit.plan }));
};

/** `yyyy-MM-dd` → `дд.мм.гггг`; не дата — как есть. */
export const formatRuDate = (iso: string): string => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    return match ? `${match[3]}.${match[2]}.${match[1]}` : iso;
};

const line = (text: string, tone: ContractConfirmTone): ContractConfirmLine => ({ text, tone });

/** «лицензии» или «абонемента»: от чего берётся срок. */
const productOf = (plan: ContractTermPlan): string => (plan.contractKind === 'lic' ? 'лицензии' : 'абонемента');

/** Строка про НДС: лицензия не облагается, у остальных зависит от поставщика. */
const vatLineOf = (plan: ContractTermPlan): ContractConfirmLine | null => {
    if (plan.contractKind === 'lic') return line('НДС не облагается', 'note');
    if (!plan.provider) return null;
    const vat = plan.provider.withTax ? 'работает с НДС' : 'работает без НДС';
    return line(`Поставщик «${plan.provider.name}» ${vat}`, 'note');
};

const compact = (lines: Array<ContractConfirmLine | null>): ContractConfirmLine[] =>
    lines.filter((item): item is ContractConfirmLine => item !== null);

const DATES_INCOMPLETE = 'Даты договора заполнены не полностью, по ним срок не считается.';
const DATES_INVALID =
    'Даты договора заданы неверно (дата «с» позже даты «по» или такой даты нет), по ним срок не считается.';

/** Почему у бюджетной организации срок именно такой: источник, округление, проблемы с датами. */
const budgetTermLines = (plan: ContractTermPlan): ContractConfirmLine[] => {
    const term = plan.term;
    if (!term) return [];
    if (term.source === 'dates' && term.dates) {
        const dates = term.dates;
        return compact([
            line(
                `Срок ${term.months} мес. посчитан по датам договора: с ${formatRuDate(plan.start)} по ${formatRuDate(plan.end)}.`,
                'note',
            ),
            dates.extraDays > 0
                ? line(
                      `Неполный месяц округлён вверх до целого: ${dates.fullMonths} полных мес. и ещё ${dates.extraDays} дн.`,
                      'warning',
                  )
                : null,
        ]);
    }
    const problem =
        term.datesProblem === 'incomplete'
            ? line(DATES_INCOMPLETE, 'warning')
            : term.datesProblem === 'invalid'
              ? line(DATES_INVALID, 'warning')
              : null;
    if (term.source === 'form') {
        return compact([problem, line(`Срок ${term.months} мес. взят из поля «Количество месяцев действия договора».`, 'note')]);
    }
    return compact([
        problem ?? line('Дат договора и срока в форме нет.', 'note'),
        line(`Срок ${term.months} мес. по количеству в КП, проверьте.`, 'warning'),
    ]);
};

const budgetLines = (plan: ContractTermPlan): ContractConfirmLine[] => {
    const intro = 'Договор для бюджетной организации.';
    if (plan.months === null || plan.total === null) {
        return [line(`${intro} Срок договора определить не удалось: заполните даты «с» и «по».`, 'warning')];
    }
    return compact([
        line(
            `${intro} Общая стоимость договора = ${formatRub(plan.monthSum)} × ${plan.months} мес. = ${formatRub(plan.total)}`,
            'main',
        ),
        line(`Сумма в месяц за единицу: ${formatRub(plan.monthSum)}`, 'note'),
        ...budgetTermLines(plan),
        vatLineOf(plan),
    ]);
};

/** Несколько лицензий действуют одновременно: их сумма в месяц названа за одну. */
const monthLineOf = (plan: ContractTermPlan): ContractConfirmLine =>
    line(
        plan.count > 1
            ? `Лицензий: ${plan.count}, сумма в месяц за одну: ${formatRub(plan.monthSum)}`
            : `Сумма в месяц: ${formatRub(plan.monthSum)}`,
        'note',
    );

const productTermLines = (plan: ContractTermPlan): ContractConfirmLine[] => {
    const product = productOf(plan);
    if (plan.months === null) return [line(`Срок ${product} определить не удалось.`, 'warning')];
    const dates = plan.datesTerm;
    const datesNote =
        dates && dates.months !== plan.months
            ? line(
                  `Даты договора (с ${formatRuDate(plan.start)} по ${formatRuDate(plan.end)}) дают ${dates.months} мес., в договор уйдёт срок ${product}: ${plan.months} мес.`,
                  'warning',
              )
            : null;
    return compact([
        line(`Срок берётся из ${product}: ${plan.months} мес.`, 'main'),
        monthLineOf(plan),
        datesNote,
        vatLineOf(plan),
    ]);
};

const advanceLines = (plan: ContractTermPlan): ContractConfirmLine[] => {
    if (plan.months === null || plan.total === null) {
        return [line('Количество товара не задано, аванс посчитать нельзя.', 'warning')];
    }
    return compact([
        monthLineOf(plan),
        line(
            `Аванс: ${plan.months} мес. × ${formatRub(plan.monthSum)} = ${formatRub(plan.total)} (по количеству товара)`,
            'main',
        ),
        vatLineOf(plan),
    ]);
};

/** Строки одного договора по варианту плана. */
export const contractConfirmLines = (plan: ContractTermPlan | null): ContractConfirmLine[] => {
    if (!plan) return [line('Не удалось определить договор: проверьте сборку.', 'warning')];
    if (plan.variant === 'budget-service') return budgetLines(plan);
    return plan.variant === 'product-term' ? productTermLines(plan) : advanceLines(plan);
};

/** Поля срока для окна: есть, пока среди договоров есть бюджетный договор услуг. */
const fieldsOf = (entries: ContractConfirmEntry[]): ContractConfirmFieldsView | null => {
    const budget = entries.flatMap(entry => (entry.plan?.variant === 'budget-service' ? [entry.plan] : []));
    const first = budget[0];
    if (!first) return null;
    return {
        start: first.start,
        end: first.end,
        months: budget.find(plan => plan.formMonths !== null)?.formMonths ?? null,
    };
};

/** Окно подтверждения целиком по договорам цели. */
export const buildContractConfirmView = (entries: ContractConfirmEntry[]): ContractConfirmView => ({
    sections: entries.map(entry => ({ key: entry.key, title: entry.title, lines: contractConfirmLines(entry.plan) })),
    fields: fieldsOf(entries),
    canConfirm: entries.length > 0 && entries.every(entry => entry.plan !== null && entry.plan.months !== null),
});

/** Итог общего договора. У лицензии и абонемента к сроку добавляется цена: в строках срока её нет. */
const commonTotalLines = (plan: ContractTermPlan | null): ContractConfirmLine[] =>
    plan?.variant === 'product-term'
        ? [...contractConfirmLines(plan), line(`Стоимость договора: ${formatRub(plan.fullSum)}`, 'main')]
        : contractConfirmLines(plan);

/** Вариант в общем договоре: срок и НДС сказаны в итоге, здесь только его суммы. */
const variantShareLines = (plan: ContractTermPlan | null): ContractConfirmLine[] => {
    const cost = plan && contractCostOf(plan);
    if (!plan || cost === null) return contractConfirmLines(plan);
    return [monthLineOf(plan), line(`Стоимость: ${formatRub(cost)}`, 'note')];
};

const TERMS_DIFFER =
    'Срок у вариантов разный: он посчитан по количеству товара. Заполните даты договора «с» и «по», и срок станет общим.';

/** Даты в окне стёрли, и срок снова взят из количества, своего у каждого варианта: общего итога нет. */
const isTermCommon = (entries: ContractConfirmEntry[]): boolean =>
    new Set(entries.flatMap(entry => entry.plan?.months ?? [])).size <= 1;

/** Окно общего договора: первым итог по всем вариантам, под ним доля каждого. */
export const buildCommonConfirmView = (entries: ContractConfirmEntry[]): ContractConfirmView => {
    const view = buildContractConfirmView(entries);
    const hasCommonTerm = isTermCommon(entries);
    return {
        ...view,
        canConfirm: view.canConfirm && hasCommonTerm,
        sections: [
            {
                key: COMMON_KEY,
                title: 'Весь договор',
                lines: hasCommonTerm
                    ? commonTotalLines(mergeContractTermPlans(entries.map(entry => entry.plan)))
                    : [line(TERMS_DIFFER, 'warning')],
            },
            ...entries.map(entry => ({ key: entry.key, title: entry.title, lines: variantShareLines(entry.plan) })),
        ],
    };
};

/** Окно по цели подтверждения. */
export const contractConfirmViewOf = (plans: ContractTermPlans, target: ContractConfirmTarget): ContractConfirmView => {
    const entries = confirmEntriesOf(plans, target);
    return target.scope === 'common' ? buildCommonConfirmView(entries) : buildContractConfirmView(entries);
};
