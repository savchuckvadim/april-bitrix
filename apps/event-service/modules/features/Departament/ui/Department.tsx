import { FC } from 'react';
import { FieldCombobox } from '@workspace/april-ui/fields';
import { useParticipants } from '../lib/use-participants';
import { DUSER_ROLE } from '../type/department-type';

const FIELDS = [
    {
        role: DUSER_ROLE.RESPONSIBLE,
        label: 'Ответственный',
        placeholder: 'Выберите сотрудника',
    },
    {
        role: DUSER_ROLE.CREATED_BY,
        label: 'Руководитель',
        // Видно, пока грузится имя руководителя не из отдела.
        placeholder: 'Руководитель по умолчанию',
    },
];

/** Кому и от чьего имени поставить следующее событие. */
export const Department: FC = () => {
    const { options, notice, getValue, choose } = useParticipants();

    return (
        <>
            {FIELDS.map(({ role, label, placeholder }) => (
                <FieldCombobox
                    key={role}
                    id={`plan-${role}`}
                    label={label}
                    options={options}
                    value={getValue(role)}
                    onChange={userId => choose(role, userId)}
                    placeholder={placeholder}
                    searchPlaceholder="Фамилия или имя…"
                    emptyText="Сотрудник не найден"
                />
            ))}
            {notice && (
                <p className="text-xs text-muted-foreground">{notice}</p>
            )}
        </>
    );
};
