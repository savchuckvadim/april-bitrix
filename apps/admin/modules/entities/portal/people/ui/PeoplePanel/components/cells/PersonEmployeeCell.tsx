import {
    employeeDetails,
    employeeWarning,
    personName,
} from '../../../../lib/view/person.view';
import type { Person } from '../../../../model';

interface PersonEmployeeCellProps {
    person: Person;
    employeesLoaded: boolean;
}

/** Кто это: ФИО, должность и отдел; связи с Битрикс24 нет — так и сказано. */
export const PersonEmployeeCell = ({
    person,
    employeesLoaded,
}: PersonEmployeeCellProps) => {
    const details = employeeDetails(person);
    const warning = employeeWarning(person, employeesLoaded);

    return (
        <div className="max-w-64 min-w-40">
            <div className="font-medium">{personName(person)}</div>
            {details && (
                <div className="text-xs text-muted-foreground">{details}</div>
            )}
            {warning && <div className="text-xs text-warning">{warning}</div>}
        </div>
    );
};
