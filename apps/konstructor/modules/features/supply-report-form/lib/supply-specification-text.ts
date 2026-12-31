import type { RootState } from '@/modules/app/model/store';
import { selectContractUnits } from '@/modules/entities/contract-document';
import { hasComplectSections } from '@/modules/entities/document-payload';
import { SPECIFICATION_DESCRIPTION } from '@/modules/features/contract-form';

/** Наполнение каждого комплекта бэк собирает из него самого: правка общей строки туда не попадёт. */
export const PRINTED_BY_COMPLECT_NOTE =
    'В наборе несколько комплектов, отчёт и заявка печатают наполнение каждого отдельно и берут его из комплекта. ' +
    'Правки наполнения, сервисов, консалтинга и Legal Tech здесь в них не попадут.';

/** Пояснение над спецификацией отчёта; null — все правки попадут в отчёт. */
export const selectSupplySpecificationNote = ({ rowSet }: Pick<RootState, 'rowSet'>): string | null =>
    hasComplectSections(rowSet.general) ? PRINTED_BY_COMPLECT_NOTE : null;

/** Подпись карточки: чья это спецификация, когда варианты проданы вместе, и где лежат остальные. */
export const selectSupplySpecificationDescription = (state: RootState): string => {
    const { units } = selectContractUnits(state);
    if (!units.length) return SPECIFICATION_DESCRIPTION;
    const open = units.find(({ isOpen }) => isOpen);
    return open
        ? `Вариант «${open.title}». Спецификации остальных вариантов правятся на экране «Договор».`
        : 'Сборка на экране. Спецификации проданных вариантов правятся на экране «Договор».';
};
