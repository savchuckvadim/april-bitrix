import { FC, useEffect } from 'react';
import { ASelect } from '@workspace/april-ui';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { DUSER_ROLE } from '../type/department-type';
import {
    loadOutsideParticipants,
    setParticipant,
} from '../model/DepartmentThunk';

export const Department: FC = () => {
    const dispatch = useAppDispatch();
    const department = useAppSelector(state => state.department);

    useEffect(() => {
        void dispatch(loadOutsideParticipants());
    }, [dispatch]);

    const handleChange = (role: DUSER_ROLE, userId: string) =>
        dispatch(setParticipant(role, userId));

    return (
        <>
            <ASelect
                label="Руководитель"
                nameForHandler={DUSER_ROLE.CREATED_BY}
                handleChange={handleChange}
                current={department[DUSER_ROLE.CREATED_BY]}
                items={department.users}
            />
            <ASelect
                label="Ответственный"
                nameForHandler={DUSER_ROLE.RESPONSIBLE}
                handleChange={handleChange}
                current={department[DUSER_ROLE.RESPONSIBLE]}
                items={department.users}
            />
            {department.notice && (
                <p className="mt-2 text-xs text-muted-foreground">
                    {department.notice}
                </p>
            )}
        </>
    );
};
