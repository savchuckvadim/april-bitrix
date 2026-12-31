import { isAnyOf, type UnknownAction } from '@reduxjs/toolkit';
// прямыми путями, мимо баррелей с UI: матчеры попадают в бандл оболочки вместе со слушателями
import { isSameOfferComposition } from '@/modules/entities/complect-variant/lib/offer-composition';
import {
    complectVariantActions,
    selectComplectMode,
    selectComposition,
} from '@/modules/entities/complect-variant/model/ComplectVariantSlice';
import { selectClientTypeOrDefault } from '@/modules/entities/deal/lib/utils/select-client-type.util';
import { offerDocumentActions } from '@/modules/entities/offer-document/model/OfferDocumentSlice';
import { offerPdfActions } from '@/modules/entities/offer-pdf/model/OfferPdfSlice';
import { documentProvidertAC } from '@/modules/entities/provider/model/DocumentProviderSlice';
import { wordTemplateAC } from '@/modules/entities/offer-template-word/model/WordTemplateSlice';
import { isRowSetContentAction } from '@/modules/entities/row-set/lib/content-actions';
import { appActions } from '../model/AppSlice';
import type { RootState } from '../model/store';

/** Срез состояния, который читают проверки устаревания: настройки и варианты сделки. */
type VariantsState = Pick<RootState, 'complectVariant'>;

/**
 * Действия, после которых готовое PDF-превью Word устарело: шапка КП
 * (получатель), поставщик, любое изменение набора строк, выбор
 * Word-шаблона и состав вариантов. Шаблон считается сменённым при выборе, при
 * загрузке выбора пользователя и при правке или удалении самого шаблона: в
 * запрос уходит selectedTemplate, а currentTemplate запоминает слепок.
 * Состав вариантов меняют записи вариантов (загрузка, запись открытого
 * варианта), их стадии (закрытый вариант выпадает из документов), открытый
 * вариант и сброс: всё это уходит в запрос полями variants и composition. У
 * следующего периода отдела сервиса наборы и стадии вариантов свои.
 * Настройки сделки (setComposition) в список не входят: КП идёт по открытому
 * варианту при любом режиме, и устаревание от них решает isOfferPreviewStale
 * по тому, что изменилось в настройках. Правки счёта (ответы, дата, номер) в
 * список не входят: превью счёт не рисует. Прочитанный ответственный сделки
 * меняет менеджера в подписи КП.
 */
export const isOfferPreviewStaleAction = isAnyOf(
    appActions.assigneeLoaded,
    offerDocumentActions.setRecipientField,
    offerDocumentActions.syncRecipientInn,
    offerDocumentActions.setRecipientCase,
    documentProvidertAC.setCurrent,
    complectVariantActions.loaded,
    complectVariantActions.itemsLoaded,
    complectVariantActions.failed,
    complectVariantActions.upsertRecord,
    complectVariantActions.setOpenVariant,
    complectVariantActions.keepPeriodBuild,
    complectVariantActions.setPeriodStage,
    complectVariantActions.reset,
    isRowSetContentAction,
    wordTemplateAC.setSelectedTemplate,
    wordTemplateAC.setCurrentTemplate,
    wordTemplateAC.setFetchedSelectedTemplates,
    wordTemplateAC.updateTemplate,
    wordTemplateAC.deleteTemplate,
);

/**
 * Включили или выключили сопроводительное письмо: флаг уходит в Word-запрос
 * (`withLetter`) и меняет готовое превью. Остальные настройки PDF (описание,
 * вид, печати и прочее) в Word-запрос не входят и его превью не трогают.
 */
export const isOfferLetterToggleAction = (action: UnknownAction): boolean =>
    offerPdfActions.setSettings.match(action) && 'withLetter' in action.payload;

/**
 * Превью КП после действия устарело. Кроме действий из
 * isOfferPreviewStaleAction, это переключатель письма и запись настроек
 * сделки, в которой изменилось то, что уходит в КП (открытый вариант, печать).
 * Смена одного режима (кто идёт в договор и отчёт) превью не устаревает: в
 * запрос КП режим не входит.
 */
export const isOfferPreviewStale = (
    action: UnknownAction,
    current: VariantsState,
    previous: VariantsState,
): boolean =>
    isOfferPreviewStaleAction(action) ||
    isOfferLetterToggleAction(action) ||
    (complectVariantActions.setComposition.match(action) &&
        !isSameOfferComposition(selectComposition(current), selectComposition(previous)));

/**
 * Режим вариантов (кто идёт в договор и отчёт о поставке) после действия стал
 * другим. Готовые результаты договора и отчёта при этом устарели.
 */
export const isComplectModeChanged = (current: VariantsState, previous: VariantsState): boolean =>
    selectComplectMode(current) !== selectComplectMode(previous);

/**
 * Менеджер сменил поставщика: id стал другим. Готовые договор и отчёт о
 * поставке напечатаны с реквизитами прежнего, номер счёта взят у его
 * нумератора. Вход (поле сделки, слепок) и откат формы счёта сменой менеджера
 * не считаются: номер и документы при них относятся к поставщику сделки.
 */
export const isManagerProviderChange = (action: UnknownAction): boolean =>
    documentProvidertAC.chosen.match(action) && action.payload.byManager && action.payload.changed;

/** Правка полей компании или сделки: через них меняется тип клиента. */
const isClientFieldsPatch = isAnyOf(appActions.patchCompany, appActions.patchDeal);

/**
 * Тип клиента стал другим: шапка, окно «Укажите тип клиента», реквизит по ИНН,
 * откат незаписанного выбора. Договор и отчёт о поставке печатаются по типу
 * клиента, готовые результаты прежнего типа устарели. Тип сравнивается так, как
 * его берут документы: не задан — организация. Правка других полей сменой не
 * считается.
 */
export const isClientTypeChange = (
    action: UnknownAction,
    current: RootState,
    previous: RootState,
): boolean =>
    isClientFieldsPatch(action) && selectClientTypeOrDefault(current) !== selectClientTypeOrDefault(previous);

/**
 * Действия, после которых загруженная спецификация договора устарела: состав
 * и суммы она берёт из набора строк, поэтому любое его изменение (включая
 * раскладку слепка) требует запросить её заново.
 */
export const isContractSpecStaleAction = isRowSetContentAction;
