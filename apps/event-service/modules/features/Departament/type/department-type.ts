import type { BXUser } from '@workspace/bx';

export enum DUSER_ROLE {
    RESPONSIBLE = 'responsible',
    CREATED_BY = 'createdBy',
}

export interface DepartmentState {
    /** Из кого выбирают участников плана: отдел сервиса и сами участники. */
    users: BXUser[];
    /** Почему в списке нет коллег; пустая строка — всё в порядке. */
    notice: string;
    [DUSER_ROLE.RESPONSIBLE]: BXUser | null;
    [DUSER_ROLE.CREATED_BY]: BXUser | null;
}
