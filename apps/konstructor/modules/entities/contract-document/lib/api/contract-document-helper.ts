import { getKonstructor, getKonstructorContract } from '@workspace/nest-konstructor-api';
import type {
    ContractGenerateRequest,
    ContractGenerateResponse,
    ContractSpecificationFormRequest,
    ContractSpecificationFormResponse,
    ContractTemplateCapabilities,
    ContractTemplateScope,
} from '../../model/dto';

/** Единственное место со сгенерированным клиентом договора. */
export class ContractDocumentHelper {
    private konstructor = getKonstructor();
    private contract = getKonstructorContract();

    /** Общая форма и спецификация по сборке (замена konstruct/contract/init) */
    async specificationForm(request: ContractSpecificationFormRequest): Promise<ContractSpecificationFormResponse> {
        return this.contract.contractSpecificationFormSpecificationForm(request);
    }

    /** DOCX договора: ссылка + комментарий в таймлайн сделки */
    async generate(request: ContractGenerateRequest): Promise<ContractGenerateResponse> {
        return this.konstructor.contractGenerateGenerateContract(request);
    }

    /** Что печатает шаблон, который бэк выберет для такого договора; документ не создаётся */
    async templateCapabilities(scope: ContractTemplateScope): Promise<ContractTemplateCapabilities> {
        return this.konstructor.contractGenerateTemplateCapabilities(scope);
    }
}
