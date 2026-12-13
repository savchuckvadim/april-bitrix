import { getAdminKonstructor1c } from '@workspace/nest-admin-api';
import type {
    OnecAllocationInput,
    OnecPayment,
    OnecPaymentPage,
    OnecPaymentsQuery,
} from '../../model';

/**
 * Единственное место импорта транспорта оплат из 1С
 * (`admin/konstructor/onec/payments`): список, ручная привязка, отвязка.
 */
export class OnecPaymentsHelper {
    private api: ReturnType<typeof getAdminKonstructor1c>;

    constructor() {
        this.api = getAdminKonstructor1c();
    }

    /** Операции портала, свежие первыми, с долями и кандидатами. */
    list(query: OnecPaymentsQuery): Promise<OnecPaymentPage> {
        return this.api.adminOnecPaymentsList(query);
    }

    /** Заменить доли операции указанными: state = resolved, способ manual. */
    resolve(
        portalId: number,
        operationId: string,
        allocations: OnecAllocationInput[],
    ): Promise<OnecPayment> {
        return this.api.adminOnecPaymentsResolve(operationId, { portalId, allocations });
    }

    /** Снять все доли операции: она снова unmatched. */
    release(portalId: number, operationId: string): Promise<OnecPayment> {
        return this.api.adminOnecPaymentsRelease(operationId, { portalId });
    }
}
