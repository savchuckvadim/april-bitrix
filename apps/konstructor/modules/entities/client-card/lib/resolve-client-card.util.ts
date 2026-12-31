import { getCrmUrl } from '@workspace/bitrix';
import type { ProspectCode } from '@workspace/april-ui/entity';
import { CLIENT_CHOICE_CODE } from './client-card-fields';
import {
    readCompanyChoice,
    type ClientChoice,
    type CompanyChoice,
    type CompanyChoiceFields,
} from './company-choice.util';

export interface ClientCardInput {
    domain: string | null;
    company: { ID: number | string; TITLE: string } | null;
    deal: { ID: number | string; TITLE?: string } | null;
    dealId: number | null;
    /** Поля компании из слепка портала (portal.company.bitrixfields). */
    companyFields: CompanyChoiceFields;
    /**
     * Текущий ИНН клиента (client-inn, `selectCurrentInn`): null — не заполнен;
     * не передан — записать некуда, блока в шапке нет.
     */
    inn?: string | null;
}

export interface ClientCard {
    company: { title: string; href: string | null } | null;
    deal: { label: string; href: string | null } | null;
    /** null — поля нет на портале (не рисуем). */
    prospect: (ClientChoice & { current: ProspectCode | null }) | null;
    status: CompanyChoice | null;
    /** Тип клиента (op_client_type компании); null — поля нет на портале. */
    clientType: CompanyChoice | null;
    /**
     * Текущий ИНН: ИНН текущего реквизита, без него op_inn компании, если он
     * не остался от другого реквизита. undefined — компании нет, ИНН записать
     * некуда; null — не заполнен.
     */
    inn: string | null | undefined;
}

/**
 * Карточка клиента для шапки — те же данные, что у шапки «Звонков»:
 * компания (ссылка на карточку CRM), сделка, прогноз, статус клиента, тип
 * клиента, ИНН.
 * Поля резолвятся по pbx-коду через слепок портала (доктрина
 * docs/pbx-fields-system.md); поля нет на портале — блок не показывается.
 */
export const resolveClientCard = (input: ClientCardInput): ClientCard => {
    const { domain, company, deal, dealId, companyFields, inn } = input;
    const raw = (company ?? null) as Record<string, unknown> | null;

    const prospect = raw
        ? readCompanyChoice(companyFields, raw, CLIENT_CHOICE_CODE.prospect)
        : null;
    const status = raw
        ? readCompanyChoice(companyFields, raw, CLIENT_CHOICE_CODE.status)
        : null;
    const clientType = raw
        ? readCompanyChoice(companyFields, raw, CLIENT_CHOICE_CODE.clientType)
        : null;

    const id = dealId ?? (deal ? Number(deal.ID) : null);

    return {
        company: company
            ? {
                  title: company.TITLE || 'Компания без названия',
                  href: getCrmUrl(domain, 'company', company.ID),
              }
            : null,
        deal: id
            ? {
                  label: `Сделка № ${id}`,
                  href: getCrmUrl(domain, 'deal', id),
              }
            : null,
        prospect: prospect
            ? {
                  current: prospect.current as ProspectCode | null,
                  items: prospect.items,
              }
            : null,
        status,
        clientType,
        inn,
    };
};
