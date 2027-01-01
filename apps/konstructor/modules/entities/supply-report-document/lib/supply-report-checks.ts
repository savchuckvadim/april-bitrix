import type { RootState } from '@/modules/app/model/store';
import { selectSupplyReportFieldsConfig } from '../../app-settings/model/AppSettingsSlice';
import { rejectedSaleBlocker, selectIsSaleUnknown, selectVariantStagesLoading } from '../../complect-variant';
import { VARIANTS_RELOAD_HINT } from '../../complect-variant/lib/reload-hint';
import {
    contractRequestBlocker,
    missingDealFields,
    missingRequisites,
    selectContractUnits,
} from '../../contract-document';
import { selectClientType } from '../../deal';
import { skippedVariantsBlocker } from '../../offer-document';
import { selectIsCurrentPeriod } from '../../service-offer/model/period.selectors';
import { selectSupplyCompanyFields, selectSupplyReportDealFields } from '../model/report-fields.selectors';
import { missingCompanyFields } from './supply-company-fields.util';
import { missingSupplyFields } from './supply-form.util';
import { shownSupplyItemsOf } from './supply-report-content';

/** Отчёт отдела сервиса запускает перезаключение: действующий комплект в него не отправляют. */
const CURRENT_PERIOD_BLOCKER =
    'Отчёт о поставке делается для следующего периода: вернитесь к документам и выберите «Следующий период»';

/** Варианты не загрузились, а продаются вместе или их режим неизвестен: в отчёт вошла бы одна сборка. */
export const REPORT_VARIANTS_FAILED_BLOCKER = `Варианты комплекта не загрузились, без них отчёт может выйти неполным: ${VARIANTS_RELOAD_HINT}`;

/**
 * Проданные варианты печатаются в отчёте и уходят в заявку: пока они
 * загружаются или одного из них собрать нельзя, отчёт был бы неполным.
 */
const variantsBlocker = (state: RootState): string | null => {
    const { status } = state.complectVariant;
    // без списка и стадий неизвестно, кто переезжает в отдел сервиса
    if (status === 'loading' || selectVariantStagesLoading(state)) return 'Варианты ещё загружаются';
    if (selectIsSaleUnknown(state)) return REPORT_VARIANTS_FAILED_BLOCKER;
    return rejectedSaleBlocker(state) ?? skippedVariantsBlocker(selectContractUnits(state).skipped);
};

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
 * период у отдела сервиса, проданные варианты и обязательные поля, если портал
 * без них не пропускает.
 */
export const supplyReportBlocker = (state: RootState): string | null =>
    (selectIsCurrentPeriod(state) ? CURRENT_PERIOD_BLOCKER : null) ??
    contractRequestBlocker(state) ??
    variantsBlocker(state) ??
    // контакты идут в отчёт и в заявку: без них отчёт ушёл бы без людей
    (state.crmContact.status === 'loading' ? 'Контакты ещё загружаются' : null) ??
    requiredFieldsBlocker(state);

/** Чего не хватает: обязательные поля сделки и компании, реквизиты, обязательные поля формы. */
export const supplyReportValidationErrors = (state: RootState): string[] => [
    ...missingCardFields(state),
    ...missingRequisites(selectClientType(state), state.bxrq.current.item),
    ...missingFormFields(state),
];
