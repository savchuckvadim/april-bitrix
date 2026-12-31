import type { AppThunk, RootState } from '@/modules/app/model/store';
import { rowSetActions, findMainRow } from '../../row-set';
import { parseV1, hasDealData } from '../lib/v1/parse-v1';
import { mapV1 } from '../lib/v1/map-v1';
import { parseSnapshotV2, restoreV2, serializeV2 } from '../lib/v2/serialize';
import { invoiceNumberOwnerFields, toSnapshotProvider } from '../lib/v2/snapshot-provider.util';
import type { RestoredState, SnapshotDocumentDrafts, SnapshotV2 } from './types';
import type { V1Record } from '../lib/v1/types';
import { SnapshotHelper, hasSnapshotApi } from '../lib/api/snapshot-helper';
import { readStoredInvoiceOwners } from '../lib/invoice-owner-storage.util';
import { snapshotFingerprint } from '../lib/snapshot-fingerprint.util';
import { snapshotWritesOf } from '../lib/snapshot-writes.util';
import { settleInvoiceOwner } from './ConfirmOwnerThunk';
import { snapshotActions, type SaveDonePayload } from './SnapshotSlice';
import { selectIsServiceSmartMode, selectServiceSmartId } from '../../service-offer/model/ServiceOfferSlice';
// утилита напрямую, мимо барреля: offer-pdf сам зовёт saveSnapshot перед генерацией
import { offerPdfForSnapshot } from '../../offer-pdf/lib/offer-pdf-snapshot.util';
import { selectDealInvoiceOwnerPair } from '../../offer-document/lib/select-invoice';
import { supplyReportActions } from '../../supply-report-document/model/SupplyReportSlice';
// прямыми путями: thunk'и вариантов зовут сохранение слепка
import { complectVariantActions } from '../../complect-variant/model/ComplectVariantSlice';
import { periodVariantsOf } from '../../complect-variant/model/period-variants.selectors';

const snapshotHelper = new SnapshotHelper();

/**
 * Вспоминание сделки: fetch слепка → v1-адаптер (или restore v2) → стейт.
 * ПОРЯДОК КРИТИЧЕН: setContext ДО restore — sync-listener матчит setContext,
 * но НЕ матчит restore, поэтому сохранённые (денормализованные) цены
 * НЕ пересчитываются (требование BC, docs/legacy-persistence.md §5.4).
 *
 * fallbackRecord — dev-фикстура: политика её использования у app-слоя
 * (listener), entity о константах приложения не знает.
 *
 * catalogReady — когда каталог ещё грузится: запросу слепка он не нужен
 * (только домен и сделка), поэтому запрос уходит сразу, а раскладка по стейту
 * (v1-адаптер, пересчёт строк) ждёт каталог. false — каталог не загрузился.
 * Не передан — каталог уже в сторе.
 */
export const restoreSnapshot =
    ({
        domain,
        dealId,
        fallbackRecord = null,
        catalogReady,
    }: {
        domain: string;
        dealId: number;
        fallbackRecord?: V1Record | null;
        catalogReady?: Promise<boolean>;
    }): AppThunk<Promise<void>> =>
    async dispatch => {
        dispatch(snapshotActions.started());
        dispatch(snapshotActions.invoiceOwnersRemembered(readStoredInvoiceOwners(domain, dealId)));
        try {
            let record: V1Record | null;
            if (hasSnapshotApi) {
                try {
                    record = await snapshotHelper.getSnapshot(domain, dealId);
                } catch (error) {
                    // API недоступен (бэк не запущен / прод без эндпоинтов):
                    // в dev продолжаем на фикстуре, иначе — error-статус
                    if (!fallbackRecord) throw error;
                    console.warn(
                        'snapshot API недоступен — dev-фикстура',
                        error,
                    );
                    record = fallbackRecord;
                }
            } else {
                record = fallbackRecord;
            }
            // слепка нет — каталог ждать незачем: вход уже знает, что сделка новая
            if (!record) {
                dispatch(snapshotActions.none());
                return;
            }

            if (catalogReady && !(await catalogReady)) {
                throw new Error('каталог не загружен — слепок не разложен');
            }
            // слепок сделки подсказывает поставщика сделки и чей номер счёта (вариант и заготовка — нет)
            // и приносит черновики документов сделки. Записан только следующий период отдела сервиса —
            // на экран идёт его сборка, а поставщик, номер и черновики остаются за ним
            const isOwn = !record.serviceSmartId;
            await dispatch(restoreSnapshotRecord(record, { isDealSnapshot: isOwn, withDocuments: isOwn }));
        } catch (error) {
            dispatch(
                snapshotActions.failed(
                    error instanceof Error
                        ? error.message
                        : 'snapshot restore failed',
                ),
            );
        }
    };

/** Запись слепка → доменное состояние: v2 как есть, v1 через адаптер; пустая запись — null. */
export const parseSnapshotRecord = (
    record: V1Record,
    catalog: RootState['catalog']['catalog'],
): RestoredState | null => {
    const v2 = parseSnapshotV2(record.rows);
    if (v2) return restoreV2(v2);
    const parsed = parseV1(record);
    // mapV1 сам добавляет parseErrors в warnings
    return hasDealData(parsed) ? mapV1(parsed, catalog) : null;
};

/**
 * Раскладка уже полученной записи слепка по стейту: v2 — как есть, v1 — через
 * адаптер. Вынесено из restoreSnapshot, потому что запись приходит не только
 * по сделке: вариант комплекта открывается тем же путём, но из своей строки.
 * Ошибки пробрасываются вызывающему — у него свой статус.
 *
 * `isDealSnapshot` — слепок самой сделки или открытого периода отдела
 * сервиса: его поставщик становится подсказкой выбора, а пара «номер счёта —
 * поставщик» — владельцем номера. Вариант и заготовка библиотеки ни
 * поставщика, ни номер не меняют.
 *
 * `withDocuments` — запись самой сделки или периода сервисного отдела: её
 * черновики документов заменяют текущие (нет их — пустые), так новый период
 * не наследует черновик чужого. Варианты и избранное черновиков не трогают.
 */
export const restoreSnapshotRecord =
    (
        record: V1Record,
        {
            isDealSnapshot = false,
            withDocuments = false,
        }: { isDealSnapshot?: boolean; withDocuments?: boolean } = {},
    ): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const restored = parseSnapshotRecord(record, getState().catalog.catalog);
        if (!restored) {
            dispatch(snapshotActions.none());
            if (withDocuments) dispatch(snapshotActions.documentsRestored({}));
            return;
        }

        // Поставщик слепка сделки — до налога и строк: слушатель налога сверяет
        // цены слепка уже с ним, второго круга пересчёта нет.
        if (isDealSnapshot && restored.provider) {
            dispatch(snapshotActions.providerRestored(restored.provider));
        }
        if (isDealSnapshot && restored.invoiceNumberOwner) {
            dispatch(snapshotActions.invoiceOwnerRestored(restored.invoiceNumberOwner));
        }

        // Налог, запечённый в цены слепка, ставим в контекст ДО restore. Без
        // него слушатель налога сравнивал бы нового поставщика с чужим
        // значением и умножал уже посчитанные цены второй раз. Слепок без
        // признака (v1, старый v2): налог неизвестен, слушатель примет налог
        // поставщика без пересчёта строк.
        dispatch(
            rowSetActions.setContext(
                typeof restored.withTax === 'boolean'
                    ? {
                          withTax: restored.withTax,
                          taxUnknown: false,
                          taxUnknownBases: undefined,
                      }
                    : {
                          taxUnknown: true,
                          // нетронутым строкам налог примется как есть, строки,
                          // собранные или пересобранные до прихода поставщика,
                          // пересчитаются
                          taxUnknownBases: Object.fromEntries(
                              [restored.general, ...restored.alternative].flatMap(set =>
                                  set.rows.map(row => [row.key, row.price.base] as const),
                              ),
                          ),
                      },
            ),
        );
        if (restored.regionCode) {
            dispatch(
                rowSetActions.setContext({
                    regionCode: restored.regionCode,
                }),
            );
        }
        dispatch(
            rowSetActions.restore({
                general: restored.general,
                alternative: restored.alternative,
            }),
        );
        const main = findMainRow(restored.general);
        dispatch(rowSetActions.selectRow(main?.key ?? null));
        dispatch(
            snapshotActions.restored({
                warnings: restored.warnings,
                templateId: restored.templateId,
                rqId: restored.rqId,
                pdf: restored.pdf,
            }),
        );
        if (withDocuments) dispatch(snapshotActions.documentsRestored(restored.documents ?? {}));
    };

/**
 * Черновики документов сделки (открытого периода) для слепка `live`, у следующего
 * периода ещё и его варианты комплекта; всё пусто — поля в слепке нет.
 */
const documentDraftsOf = (state: RootState, live: SnapshotV2): SnapshotDocumentDrafts | null => {
    const supplyReport = state.supplyReport.draft;
    const contractFields = state.contractDocument.keptFields;
    const periodVariants = periodVariantsOf(state, live);
    const drafts: SnapshotDocumentDrafts = {
        ...(Object.keys(supplyReport).length ? { supplyReport } : {}),
        ...(Object.keys(contractFields).length ? { contractFields } : {}),
        ...(periodVariants ? { periodVariants } : {}),
    };
    return Object.keys(drafts).length ? drafts : null;
};

/**
 * Слепок v2 текущего состояния — общий сборщик для сделки и для варианта:
 * оба пишут одно и то же, разница только в адресе (variantSmartId).
 * Черновики документов (`withDocuments`) пишет только слепок самой сделки:
 * вариант, открытый позже, не должен приносить их старую копию.
 * Без сделки слепка нет; `isNewDeal` — сделка как раз создаётся: её номер
 * проставит бэк, когда сохранит слепок.
 */
export const buildCurrentSnapshotV2 = (
    state: RootState,
    { withDocuments = false, isNewDeal = false }: { withDocuments?: boolean; isNewDeal?: boolean } = {},
): SnapshotV2 | null => {
    const { dealId, domain } = state.app;
    const user = state.app.bitrix.user;
    const { general, alternative, context } = state.rowSet;
    if ((!dealId && !isNewDeal) || !domain || !general.rows.length) {
        return null;
    }
    const main = findMainRow(general);
    const snapshot = serializeV2({
        state: {
            regionCode: context.regionCode,
            contractCode: main?.refs.contractCode ?? null,
            supplyCode: main?.refs.supplyCode ?? null,
            general,
            alternative,
            templateId: state.snapshot.templateId,
            rqId: state.snapshot.rqId,
            pdf: offerPdfForSnapshot(state.offerPdf),
            // «неизвестный» налог (слепок без признака) не пишем как false
            withTax: context.taxUnknown ? null : context.withTax,
            provider: toSnapshotProvider(state.documentProvider.current),
            invoiceNumberOwner: selectDealInvoiceOwnerPair(state),
        },
        dealId,
        domain,
        userId: user ? Number(user.ID) || null : null,
        // «следующий период» сервисного отдела — слепок со смартом, иначе обычный
        serviceSmartId: selectServiceSmartId(state),
        savedAt: new Date().toISOString(),
    });
    const documents = withDocuments ? documentDraftsOf(state, snapshot) : null;
    return documents ? { ...snapshot, documents } : snapshot;
};

/**
 * Сохранение текущего состояния как слепка v2 (POST upsert по domain+dealId).
 * Возвращает успех — UI показывает «Сохранено» ПО ФАКТУ ответа (front-refactor).
 * v1-запись перезаписывается v2-форматом; чтение поддерживает оба. Тело
 * собирается в момент вызова. Поставщика только что сменили или чей номер счёта,
 * ещё неизвестно — запрос ждёт выяснения, и пара «номер — поставщик» берётся
 * после него (settleInvoiceOwner). Начали за это время новое сохранение того же
 * периода — уйдёт только оно. Запись пары, которая уже в пути, запрос тоже пропускает вперёд
 * (snapshotWritesOf). Сохранения одной записи идут строго по одному: два
 * отправителя подряд («Создать сделку» и счёт, saveDone-слушатели) не шлют
 * параллельных запросов; дождавшийся с тем же телом второй раз его не шлёт.
 */
export const saveSnapshot =
    (options: SaveDonePayload = {}): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        const state = getState();
        const { dealId, domain } = state.app;

        if (!dealId || !domain) {
            dispatch(snapshotActions.saveFailed('Сделка не определена'));
            return false;
        }
        // элемента следующего периода ещё нет: его сборка легла бы в слепок самой
        // сделки и заменила бы действующий комплект
        if (selectIsServiceSmartMode(state) && !selectServiceSmartId(state)) {
            dispatch(snapshotActions.saveFailed('следующий период ещё не создан, сохраните сделку'));
            return false;
        }
        const snapshot = buildCurrentSnapshotV2(state, { withDocuments: true });
        if (!snapshot) {
            dispatch(snapshotActions.saveFailed('Нечего сохранять'));
            return false;
        }

        dispatch(snapshotActions.saveStarted());
        try {
            const ownerSettled = dispatch(settleInvoiceOwner());
            const bodyNow = (): SnapshotV2 =>
                ownerSettled
                    ? { ...snapshot, ...invoiceNumberOwnerFields(selectDealInvoiceOwnerPair(getState())) }
                    : snapshot;
            await snapshotWritesOf(domain, dealId).save(() => snapshotHelper.saveSnapshot(bodyNow()), {
                ready: ownerSettled,
                recordKey: String(snapshot.serviceSmartId ?? ''),
                // дождались запроса в полёте, и он записал ту же сборку (два отправителя подряд), — запроса нет
                fingerprint: () => snapshotFingerprint(bodyNow()),
            });
            // черновик блока «Поставка» и варианты периода теперь на сервере, кто бы ни сохранял; у другого периода они свои
            if (selectServiceSmartId(getState()) === selectServiceSmartId(state)) {
                const { supplyReport = {}, periodVariants } = snapshot.documents ?? {};
                dispatch(supplyReportActions.draftSaved(supplyReport));
                if (periodVariants) dispatch(complectVariantActions.periodVariantsSaved(periodVariants));
            }
            dispatch(snapshotActions.saveDone(options.variantsWrittenByCaller ? options : undefined));
            return true;
        } catch (error) {
            dispatch(
                snapshotActions.saveFailed(
                    error instanceof Error
                        ? error.message
                        : 'snapshot save failed',
                ),
            );
            return false;
        }
    };
