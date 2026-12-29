import type { BXUser } from '@workspace/bx';
import { customAxios } from '@workspace/nest-event-service-api';
import { EVENT_SALES_API_URL } from '@/modules/app/consts/backend-url';

interface DepartmentResponse {
    department: { allUsers: BXUser[] };
}

/**
 * Состав отдела отдаёт общий модуль отделов: он открыт в бэке продаж, у бэка
 * сервиса такой ручки нет. Отдел просим свой — «service».
 */
export const fetchServiceDepartment = async (
    domain: string,
): Promise<BXUser[]> => {
    const response = await customAxios<DepartmentResponse>({
        url: `${EVENT_SALES_API_URL}api/bx/department`,
        method: 'POST',
        data: { domain, department: 'service' },
    });
    return response?.department?.allUsers ?? [];
};
