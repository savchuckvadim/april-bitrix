// Тег «Admin Konstructor 1C» сгенерирован, но в ручной баррель
// `@workspace/nest-admin-api/src/generated/index.ts` не внесён, поэтому клиент
// берётся прямым путём к сгенерированному файлу. Появится строка в барреле —
// импорт сменится на корневой `@workspace/nest-admin-api`.
import { getAdminKonstructor1c } from '@workspace/nest-admin-api/src/generated/admin-konstructor-1c/admin-konstructor-1c';
import type {
    OnecAllocationInput,
    OnecPayment,
    OnecPaymentPage,
    OnecPaymentsQuery,
} from '../../model';
import { toOnecPayment, toOnecPaymentPage } from '../onec-payment-normalize.util';

/**
 * Единственное место импорта транспорта оплат из 1С
 * (`admin/konstructor/onec/payments`): список, ручная привязка, отвязка.
 * Ответы сразу приводятся к доменным типам.
 */
export class OnecPaymentsHelper {
    private api: ReturnType<typeof getAdminKonstructor1c>;

    constructor() {
        this.api = getAdminKonstructor1c();
    }

    /** Операции портала, свежие первыми, с долями и кандидатами. */
    async list(query: OnecPaymentsQuery): Promise<OnecPaymentPage> {
        return toOnecPaymentPage(await this.api.adminOnecPaymentsList(query));
    }

    /** Заменить доли операции указанными: state = resolved, способ manual. */
    async resolve(
        portalId: number,
        operationId: string,
        allocations: OnecAllocationInput[],
    ): Promise<OnecPayment> {
        return toOnecPayment(
            await this.api.adminOnecPaymentsResolve(operationId, { portalId, allocations }),
        );
    }

    /** Снять все доли операции: она снова unmatched. */
    async release(portalId: number, operationId: string): Promise<OnecPayment> {
        return toOnecPayment(await this.api.adminOnecPaymentsRelease(operationId, { portalId }));
    }
}
