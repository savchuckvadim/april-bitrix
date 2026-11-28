'use client';

import { useSupplyReadiness } from '../hooks/use-supply-readiness';
import { SupplyReadinessRow } from './SupplyReadinessRow';

/**
 * Чек-лист готовности отчёта в итоге: по блокам с обязательными полями
 * «заполнено N из M», строка «Контакты» с числом контактов. Строка ведёт к
 * своему блоку на экране.
 */
export const SupplyReadinessList = () => {
    const readiness = useSupplyReadiness();

    return (
        <ul aria-label="Готовность отчёта" className="flex flex-col gap-0.5 border-t pt-3">
            {readiness.rows.map(row => (
                <SupplyReadinessRow key={row.id} row={row} onSelect={readiness.goTo} />
            ))}
        </ul>
    );
};
