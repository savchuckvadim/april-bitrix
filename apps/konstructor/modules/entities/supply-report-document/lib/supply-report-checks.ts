import type { RootState } from '@/modules/app/model/store';
import { selectSupplyReportFieldsConfig } from '../../app-settings/model/AppSettingsSlice';
import { selectVariantStagesLoading } from '../../complect-variant';
import { contractRequestBlocker, missingDealFields, missingRequisites } from '../../contract-document';
import { selectClientType } from '../../deal';
import { selectModeVariantsPayload, skippedVariantsBlocker } from '../../offer-document';
import { selectIsCurrentPeriod } from '../../service-offer/model/period.selectors';
import { selectSupplyCompanyFields, selectSupplyReportDealFields } from '../model/report-fields.selectors';
import { missingCompanyFields } from './supply-company-fields.util';
import { missingSupplyFields } from './supply-form.util';
import { shownSupplyItemsOf } from './supply-report-content';

/** Отчёт отдела сервиса запускает перезаключение: действующий комплект в него не отправляют. */
const CURRENT_PERIOD_BLOCKER =
    'Отчёт о поставке делается для следующего периода: вернитесь к документам и выберите «Следующий период»';

/** Обязательные поля сделки и компании без значения, в порядке экрана. */
const missingCardFields = (state: RootState): string[] => [
    ...missingDealFields(state.contractDocument.dealFields, selectSupplyReportDealFields(state)),
    ...missingCompanyFields(selectSupplyCompanyFields(state)),
];

/** Обязательные видимые поля формы «Поставка» без значения. */
const missingFormFields = (state: RootState): string[] =>
    missingSupplyFields(shownSupplyItemsOf(state), state.supplyReport.files);

/**
 * Портал не пропускает отчёт с пустыми обязательными полями (настройка
 * `supply_report_required_mode`). Пока форма «Поставка» не прочитана, неизвестно,
 * всё ли заполнено; без слепка портала экран её и не запрашивает.
 */
const requiredFieldsBlocker = (state: RootState): string | null => {
    if (selectSupplyReportFieldsConfig(state).requiredMode !== 'block') return null;
    const { formStatus } = state.supplyReport;
    if (formStatus === 'error') return 'Форма «Поставка» не загрузилась: откройте отчёт ещё раз';
    if (formStatus === 'idle' && state.portal.status === 'failed') {
        return 'Настройки портала не загрузились: обновите конструктор';
    }
    if (formStatus !== 'ready') return 'Форма «Поставка» ещё загружается';
    const missing = [...missingCardFields(state), ...missingFormFields(state)];
    return missing.length ? `Заполните обязательные поля: ${missing.join('; ')}` : null;
};

/**
 * Почему отчёт сейчас не собрать — те же условия, что у договора, следующий
 * период у отдела сервиса и обязательные поля, если портал без них не
 * пропускает. С заявкой (процесс поставки включён) отчёт ещё и отправляет
 * участников-вариантов в сервисный отдел: участник, которого собрать нельзя,
 * блокирует формирование.
 */
export const supplyReportBlocker = (state: RootState): string | null =>
    (selectIsCurrentPeriod(state) ? CURRENT_PERIOD_BLOCKER : null) ??
    contractRequestBlocker(state) ??
    // стадии вариантов ещё в пути — кто переезжает в отдел сервиса, пока неизвестно
    (selectVariantStagesLoading(state) ? 'Варианты КП ещё загружаются' : null) ??
    // контакты идут в отчёт и в заявку: без них отчёт ушёл бы без людей
    (state.crmContact.status === 'loading' ? 'Контакты ещё загружаются' : null) ??
    (state.supplyReport.needProcess ? skippedVariantsBlocker(selectModeVariantsPayload(state).skipped) : null) ??
    requiredFieldsBlocker(state);

/** Чего не хватает: обязательные поля сделки и компании, реквизиты, обязательные поля формы. */
export const supplyReportValidationErrors = (state: RootState): string[] => [
    ...missingCardFields(state),
    ...missingRequisites(selectClientType(state), state.bxrq.current.item),
    ...missingFormFields(state),
];
