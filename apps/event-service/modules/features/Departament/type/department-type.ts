import type { BXUser } from '@workspace/bx';

export enum DUSER_ROLE {
    RESPONSIBLE = 'responsible',
    CREATED_BY = 'createdBy',
}

export interface DepartmentState {
    /** Сотрудники отдела сервиса — из них выбирают участников плана. */
    users: BXUser[];
    [DUSER_ROLE.RESPONSIBLE]: BXUser | null;
    [DUSER_ROLE.CREATED_BY]: BXUser | null;
}
