import type {
    ExistingServiceDeal,
    HandoverMode,
    HandoverPrepared,
    HandoverResult,
} from '@/modules/entities/service-handover';
import type { SupplyRpaSearchStatus } from '@/modules/entities/supply-report-document';
import type { HandoverForm } from '../model/types';

export interface HandoverTargetOption {
    mode: HandoverMode;
    label: string;
    hint: string;
}

const dealLabel = ({ id, title }: Pick<ExistingServiceDeal, 'id' | 'title'>): string =>
    title ? `№ ${id} «${title}»` : `№ ${id}`;

/** Почему окно спрашивает про уже созданную сделку. */
export const existingDealNote = ({ matchedBy }: ExistingServiceDeal): string =>
    matchedBy === 'link'
        ? 'По этой сделке клиент уже передан в отдел сервиса.'
        : 'У компании есть открытая сервисная сделка. Она может быть от другой поставки: проверьте перед обновлением.';

/** Битрикс не ответил, есть ли уже сервисная сделка; null — проверка прошла. */
export const serviceDealCheckNote = ({
    isServiceDealCheckFailed,
}: Pick<HandoverPrepared, 'isServiceDealCheckFailed'>): string | null =>
    isServiceDealCheckFailed
        ? 'Битрикс не ответил, есть ли уже сервисная сделка у этого клиента. При передаче проверим ещё раз.'
        : null;

/** Обновить найденную сделку или создать новую. */
export const handoverTargetOptions = (deal: ExistingServiceDeal): HandoverTargetOption[] => [
    {
        mode: 'update',
        label: `Обновить сделку ${dealLabel(deal)}`,
        hint: 'Поля, товары и состав этой сделки заменятся данными из отчёта.',
    },
    { mode: 'create', label: 'Создать новую сделку', hint: 'Прежняя сервисная сделка останется как есть.' },
];

/** Почему передать нельзя прямо сейчас; null — можно. */
export const handoverBlocker = (form: Pick<HandoverForm, 'manager'>, isDealSaving: boolean): string | null => {
    if (!form.manager) return 'Выберите менеджера ОС';
    return isDealSaving ? 'Сделка ещё сохраняется, подождите несколько секунд' : null;
};

/** Открытая заявка RPA этой сделки: доведённая до конца, она создаст вторую сервисную сделку. */
export const openRpaWarning = (rpaId: number | null, rpaSearch: SupplyRpaSearchStatus): string | null => {
    const close = 'закройте её как неуспешную: доведённая до конца, она создаст вторую сервисную сделку.';
    if (rpaId) return `У сделки открыта заявка на поставку № ${rpaId}. После передачи ${close}`;
    return rpaSearch === 'failed'
        ? `Битрикс не ответил, есть ли у сделки открытая заявка на поставку. Проверьте это в сделке и, если она есть, после передачи ${close}`
        : null;
};

/** «Сервисная сделка № 321 создана» */
export const handoverResultTitle = ({ action, dealId }: Pick<HandoverResult, 'action' | 'dealId'>): string =>
    `Сервисная сделка № ${dealId} ${action === 'created' ? 'создана' : 'обновлена'}`;
