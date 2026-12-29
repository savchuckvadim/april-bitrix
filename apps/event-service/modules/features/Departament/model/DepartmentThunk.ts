import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import type { BXUser } from '@workspace/bx';
import { API_METHOD, hook as hookAPI } from '@workspace/api';
import { departmentActions } from './DepartmentSlice';
import { DUSER_ROLE } from '../type/department-type';
import {
    getDepartmentFromLocalStorage,
    saveDepartmentToLocalStorage,
} from '../api/local-api';

interface DepartmentSessionResponse {
    allUsers: BXUser[];
}

/**
 * Участники плана по умолчанию ставятся сразу, список отдела догружается:
 * отчёт можно отправить, не дожидаясь списка.
 */
export const getDepartment =
    (domain: string, currentUser: BXUser) => async (dispatch: AppDispatch) => {
        dispatch(
            departmentActions.setDefaultParticipants({ domain, currentUser }),
        );

        const cached = getDepartmentFromLocalStorage(domain);
        if (cached) {
            dispatch(departmentActions.setUsers(cached));
            return;
        }

        const response = (await hookAPI.service(
            'full/department',
            API_METHOD.POST,
            'department',
            { domain },
        )) as DepartmentSessionResponse | null;

        if (response?.allUsers) {
            dispatch(departmentActions.setUsers(response.allUsers));
            saveDepartmentToLocalStorage(response.allUsers, domain);
        }
    };

export const setParticipant =
    (role: DUSER_ROLE, userId: string) =>
    (dispatch: AppDispatch, getState: AppGetState) => {
        const user = getState().department.users.find(
            item => Number(item.ID) === Number(userId),
        );
        if (user) {
            dispatch(departmentActions.setParticipant({ role, user }));
        }
    };
