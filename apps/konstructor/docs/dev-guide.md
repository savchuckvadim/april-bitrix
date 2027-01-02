# Конструктор — гайд разработчика

Куда смотреть и где что менять. Домен: [legacy-core.md](./legacy-core.md),
слепки: [legacy-persistence.md](./legacy-persistence.md), план: [migration-plan.md](./migration-plan.md),
статус: [port-status-2026-07-29.md](./port-status-2026-07-29.md), для пользователя: [user-guide.md](./user-guide.md).

## 1. Карта стора (`modules/app/model/store.ts`)

| Ключ | Модуль | Что хранит | Легаси-аналог |
|---|---|---|---|
| `catalog` | `entities/catalog` | ВСЕ справочники: комплекты, поставки (ОД), договоры, регионы, сервисы, **прайс-таблицы** (`catalog.prices`), академия | `price`, `products`(матрица), `profs`, `universals`, `od`, справочники `contract`/`region`, чекбокс-каталоги |
| `rowSet` | `entities/row-set` | Коммерческое состояние: general-сет + comparison-сеты; каждая строка (`KRow`) несёт `refs` + `composition` + `price`; контекст (регион, налог) | `rows`, `products.current`, `currentComplect`, все чекбокс-слайсы |
| `snapshot` | `entities/snapshot` | Статус вспоминания (`idle→loading→restored\|none\|error`), warnings, templateId | `remember` |
| `app` | `modules/app` | domain/user/**dealId**/deal/company, init-флаги | `app` |
| `documentProvider` | `entities/provider` | Поставщик → налог | `documentProvider` |
| `offerDocument` | `entities/offer-document` | Шапка КП: получатель (pbx op_inn/op_name/op_position, падежи с бэка), счёт (2 вопроса, оба «Нет» по умолчанию; дата `first_pay_date` и номер `invoice_number` пишутся в сделку по blur; пустой номер перед формированием берётся у нумератора, `takeInvoiceNumber`), статус генерации | `document.current.recipient`, `documentInvoice` |
| `contractDocument` | `entities/contract-document` | Договор: поля сделки (pbx-коды, запись в Bitrix по blur), спецификация с бэка (`contract/specification-form`), статус генерации | `documentContract`, `documentContractBase`, `documentContractSpecification`, `pbxDeal` |
| `supplyReport` | `entities/supply-report-document` | Отчёт о поставке: 15 полей формы (`document-supply-report/form`), файлы договора/счёта (base64), формат отчёта (Word или PDF), открытая заявка RPA, статус генерации | `documentContractSupply`, `pbxContact`, `documentContract.isSupplyReport` |
| `appSettings` | `entities/app-settings` | Портальные настройки приложения (`GET app-settings/konstructor?domain`, swrCache со `staleAfterMs: 0`: старое сразу, свежее в фоне на каждом старте): флаги экранов и строгость предупреждений о составе (`alertLevels`) | хардкод по домену (`withZoffer`) |
| `zakupki` | `entities/zakupki` | «3 КП для торгов»: настройки двух поставщиков (свои/портала, `zakupki-settings`), черновик правок, генерация `zakupki-offer/create`. Карточка `ZakupkiCard` стоит во вкладке «Настройка» экрана КП при обоих способах сборки (Word и PDF) | `zoffer` |
| `compositionView` | `features/composition-editor` | Личная настройка: вид наполнения (`cards / flat / dense / summary`) и видимость весов. При старте — копия из localStorage, затем app-cache (Redis + `app_cache`, ключ `composition-view`) как источник истины | — |
| `serviceOffer` | `entities/service-offer` | Сервисный отдел: открытый период `mode` — «текущий» (слепок и поля сделки) / «следующий» (слепок со serviceSmartId и поля элемента смарта service_offer), `smartId`, поля смарта и их значения (`fields`, `values`), введённое до создания элемента (`pending`), оставленная сборка периода (`parked`); отправка в смарт — через deal-send `target`; подробно — «Два периода отдела сервиса» ниже | `serviceOffer`, `service-department/*` |
| `portal` | `entities/portal` | pbx PortalModel: **`bitrixfields` — источник UF-id** (решение B4) | `bitrixFields` из init |
| остальное | offer-/base-template, deal, bxrq | документы/шаблоны (перенесены ранее) | — |

**Слайса `product` НЕТ намеренно**: продукт — чистая функция
`buildGarantRow(catalog, комплект, поставка, договор, регион)` по требованию
(план §2.1, вместо предгенерированной матрицы). **Слайса `price` НЕТ**: таблицы
в `catalog.prices`, формулы в `row-set/lib/price`, цены строк — в `KRow.price`.

## 2. Структура `entities/row-set` (после рефакторинга 2026-07-29)

```
row-set/
  model/
    types.ts        # KRow, RowSet, RowPrice, RowRefs… (+quantityLocked, totalPrice)
    RowSetSlice.ts  # состояние + экшены (upsertRow, editRowCommercial, restore…)
    selectors.ts    # selectGeneralSet/MainRow/SelectedRow/EditingSetId…
    listeners.ts    # регистраторы реакций (sync / provider-tax / academy)
  lib/
    price/          # ЦЕНООБРАЗОВАНИЕ
      tax.util.ts             # TAX_COEFFICIENT, isTaxApplied, applyTaxChange ← ЕДИНСТВЕННОЕ место «налог ≠ LIC»
      price-table.util.ts     # findProfBasePrice, findPackagePrice, regionScope
      period-price.util.ts    # calcPeriodPrice (×срок ×налог ×скидка), makeRowPrice
      commercial-edit.util.ts # applyCommercialEdit (цена/кол-во/скидка/сумма), finalizeRowPrice
      commercial-input.util.ts# разбор ввода, подписи («Аванс»), display-значения
    row/            # СТРОКА (сборка по требованию)
      build-garant-row.util.ts / build-service-row.util.ts / build-academy-row.util.ts
      contract-quantity.util.ts # количество после смены договора ← ЕДИНСТВЕННОЕ место правила
    set/            # СЕТ (набор строк)
      set-ops.util.ts         # create/upsert/remove, findMainRow, leadGarantRow
      set-quantity.util.ts    # единое количество сета
      set-contract.util.ts    # договор набора: changeSetContract (всё или ничего)
      set-row-change.util.ts  # правка товара в наборе: changeRowRefsInSet / applyRowToSet (договор товара — договор набора)
      set-access-kind.util.ts # alignSetToLead: вид доступа и договор набора по ведущему товару
      set-contract-notice.util.ts # тексты: уведомление о договоре набора, отказ «Договор общий для набора: …»
      set-cascade.util.ts     # удаление с каскадом, normalizeCollapsed
      total-row.util.ts       # свёрнутая total-строка (+ totalPrice-override)
      sync-set.util.ts        # syncSetWithComposition — пересборка сета
      set-tax.util.ts         # массовая смена налога (слепко-безопасная)
      academy-drop.util.ts    # детект выпавшей академии
    __tests__/      # pricing / row-set / commercial-input
    round.util.ts   # round2 — единая точка округления
```

## 3. Поток данных

```
boot: AppThunk.initial → app-init.util (Bitrix.start → placement DEAL|COMPANY → dealId
      (из компании — открытая сделка sales_base: слепок портала → воронка и финальные стадии →
      deal.getList по COMPANY_ID + CATEGORY_ID + CLOSED=N → pickCompanyDeal, самая свежая;
      такой нет — dealId=null, компания читается company.get, работа идёт на компании без сделки;
      лид и прочие карточки — экран NoEntityScreen) → сделка+компания) → setAppData
listeners (app/model/listeners/start-store-listeners.ts):
  setAppData → initCatalog + initProviders + initPortal + fetchBXRQ (реквизиты по компании)
  setAppData → fetchAppSettings (портальные флаги через swrCache) + сброс шапок документов (offerDocument/contractDocument/supplyReport/zakupki)
  (данные только с nest konstructor: фикстур в рантайме нет; HTML-КП /offer/** со старта не грузится)
  init v2 → catalog: комплекты/инфоблоки/поставки/договоры/регионы (по порталу, own_abs)/меры
  (catalog.measures, bitrixId для productRows)/цены. Тексты поставок для договоров живут на бэке
  шаблонами по числу ОД (SupplyTextService, back/libs/garant/src/supply); фронт знает только
  supply.quantityForKp (подпись КП) и contractPropSuppliesQuantity; при генерации бэк дополняет
  payload по supply.code (X-ОД — x_<type>_<n>).
  initPortal.fulfilled|rejected | providers.setFetched | snapshot.providerRestored → applyDealProvider: поле сделки
  document_provider → слепок сделки (providerId, потом providerName) → настройка пользователя → первый; ждёт
  портал (иначе слепок и поле сделки дали бы два пересчёта налога); выбор этой сессии (documentProvider.pinned)
  не перебивается (и setFetched из обновлённого кэша тоже). Слепок сделки (restoreSnapshot, isDealSnapshot) кладёт поставщика ДО строк; вариант
  и заготовка поставщика не меняют, заготовка его и не пишет. У периода сервисного отдела поставщик свой:
  serviceOffer.periodOpened снимает pinned, setServicePeriod выбирает его заново по полю и слепку периода
  выбор пользователя при входе (initProviders): более свежий (savedAt) из app-cache и копии в localStorage
  (konstructor:document-provider:<domain>:<bxUserId>); сервер не ответил (401) или пуст — копия; свежий список из
  onUpdate, пришедший раньше настройки, сохранённым старым не подменяется
  выбор менеджера (setCurrentProvider): setCurrent + chosen → app-cache (очередь «последний выбор») и копия в
  браузере (дефолт новых сделок) + поле сделки или смарта следующего периода сразу (writePeriodField, у каждого
  периода своя очередь; портал ещё грузится — запись
  ждёт initPortal.fulfilled, портал упал или «Field not found» — молча; иная ошибка последнего выбора — тост из
  useChooseProvider); откат формы счёта — setDealProvider (сделка без app-cache)
  номер счёта привязан к поставщику: номер экрана КП (offerDocument.invoiceNumberProviderId), выданный в сессии
  (lastIssuedInvoiceProviderId) и номер сделки (snapshot.invoiceNumberOwner — пара «номер — поставщик», пишется в
  слепок и копией в браузере; номер в сделке другой — поставщик слепка) подставляются только своему поставщику (selectOfferInvoice,
  selectInitialInvoiceNumber); поле invoice_number не стирается. Пару ставят запись номера в сделку с экрана КП,
  номер нумератора, renumber бэка (applyRenumberedInvoice) и выдача счёта (поставщик на момент запроса)
  adoptIssuedInvoiceNumber: номер, записанный сервером (isNumberWrittenByServer), правит app.bitrix.deal (patchDeal);
  введённый менеджером, не записанный сервером и renumber PDF-КП пишутся в поле сделки отсюда; экраны КП, счёта и «Поставка» (selectDealInvoiceNumberForProvider) видят его без перезагрузки.
  Документ следующего периода (isNextPeriod в запросе) сервер в сделку не записывает: номер отсюда уходит в элемент смарта,
  в тот период, для которого документ вышел. КП Word собирает очередь, ответа экран не ждёт: запрос несёт ещё serviceSmartId,
  и сменённый номер в элемент пишет бэк
  persistDealProvider: слепок открытого периода (самой сделки или запись с serviceSmartId) перечитывается с сервера, и меняются в нём только пара и поставщик (номер,
  которого в паре нет, при входе считается номером поставщика слепка) — правки менеджера, статус сохранения и варианты
  не затронуты; у следующего периода без элемента смарта записи ещё нет, пара уйдёт с первым сохранением. Зовут: snapshot.invoiceNumberOwned с новой парой и откат формы
  счёта (invoice-owner.listener), смена поставщика менеджером (setupProviderChangeListener → leaveDealProvider). Пара
  сразу ложится и в браузер (konstructor:invoice-owner:<domain>:<dealId>, до 10 последних номеров сделки): слепка нет,
  он v1 или запись упала — при входе её читает restoreSnapshot (snapshot.rememberedInvoiceOwners, слабее пары слепка),
  а на сервер унесёт следующий saveSnapshot
  (selectDealInvoiceOwnerPair: явной, даже если владелец был известен только по поставщику прежнего слепка). Порядок с
  saveSnapshot — snapshotWritesOf: дописывание ждёт сохранение в пути, сохранение ждёт уже ушедший запрос дописывания
  (его предел 8 с, SnapshotHelper); сохранения одной записи идут строго по одному, а дождавшееся запроса в полёте
  с тем же телом второй раз не уходит (routing.md, §3 «Очередь записи слепка»). Пара из слепка при входе — snapshot.invoiceOwnerRestored, записи не вызывает
  documentProvider.chosen с byManager и changed (isManagerProviderChange) → ничьи номера становятся номерами прежнего
  (claimInvoiceNumbers, invoiceNumberClaimed; номер сделки ждёт портал и слепок сделки, до портала его прежний поставщик —
  записанный в document_provider; слепок не прочитался — это догадка, владелец из записи сервера её перебивает) +
  leaveDealProvider + generateStale договора и отчёта о поставке. leaveDealProvider перед записью один раз перечитывает
  сделку: счёт могли выдать в другой вкладке, а ответ здесь — потеряться. Незнакомый номер ложится в app.bitrix.deal, его
  владелец — пара из браузера, иначе прежний поставщик как догадка (её тоже перебивает запись сервера). Сделка не
  прочиталась и со второго раза — поставщик и пара записи с другим номером остаются как были. Смены идут по порядку
  (enqueueProviderSync), откат формы счёта — той же очередью (syncDealProvider). saveSnapshot ждёт незаконченную смену,
  не дольше 4 с, и сверяет догадку с записью (settleInvoiceOwner): сохранение кладёт в слепок нового поставщика, и номер
  с невыясненным владельцем достался бы ему. Результат, пришедший после смены
  поставщика во время формирования, тоже помечается устаревшим
  bxrq.setFetched | initPortal.fulfilled | app.patchCompany | snapshot.restored → setCurrentRqItems по типу
  клиента (selectClientTypeOrDefault: компания → сделка → организация) и rqId слепка;
  bxrq.setCurrentRqItems | setCurrentItem | saveBaseCreating → snapshot.setRqId
  dealId × каталог готов → restoreSnapshot → rowSet.restore
  «Создать сделку» в компании без сделки (features/deal-send, model/create-new-deal.ts): POST deal-send/background
  (requestKey и сборка: бэк положит её под сделку, даже если вкладку закрыли) → опрос status/{operationId}, пока в нём
  нет dealId → setDealId → saveSnapshot → опрос того же задания до конца записи → deal.get → setDeal → initPortal со
  сделкой (отдел, поставщик, варианты); saveDone без восстановления → snapshot.adopted (вход `/` не ждёт слепка).
  Битрикса ждёт очередь бэка: номер не пришёл за 8 с — подсказка «Битрикс отвечает медленно» (creationSlowed), ждём до
  пятнадцати минут. Повтор с тем же requestKey второй сделки не заводит: у сделки есть метка ORIGIN_ID. Открытую сделку
  компании ищет бэк прямо перед созданием, отказ приходит причиной в статусе. Бэк без фоновой ручки (404) — прежний
  POST deal-send, и перед ним ищет браузер (companyDealRefusal). К документам кнопка ведёт, когда в сделку ушло то, что
  на экране (isSentBuildCurrent): правки за время ожидания оставляют менеджера на «Ценах», медленный Битрикс не держит.
  Сделку сохранили позже из другой вкладки (result.superseded в статусе) — свою сборку поверх не кладём, остаёмся на
  «Ценах» и говорим об этом
  Сделку создают только явные кнопки: «Создать сделку» и «Создать сделку и выставить счёт» (экспресс-счёт из
  компании, issueInvoice → createDealForInvoice). Вторая — та же отправка sendDeal, но счёт ждёт только фазу
  «принята» (dealId), не дольше INVOICE_DEAL_CREATE_WAIT_MS; подтверждение идёт в фоне. Не дождался — «создание ещё
  идёт», и этот текст сам сменяется итогом (useDealCreationError). Дальше план first:
  слепок → fetchComplectVariants новой сделки (смарт есть, список idle) → ensureFirstVariant → счёт. Отказ после
  создания — «Сделка создана, счёт не выставлен: …», повтор идёт в созданную сделку. Фоновые сохранения
  (saveDealIfChanged, saveDealBeforeDocument) без сделки ничего не делают
  initPortal.fulfilled × dealId × смарт вариантов → fetchComplectVariants
  initPortal.fulfilled → initServiceOffer (сервисный отдел: слепки периодов; иначе выходит сам)
  offerDocument.* | documentProvider.setCurrent | любое действие набора строк (isRowSetContentAction: правки строк,
  сворачивание, наборы для сравнения, раскладка слепка) | выбор Word-шаблона (app/lib/stale-actions) → PDF-превью КП
  помечается устаревшим (needUpdate), само не перезапрашивается
вход `/` (processes/konstructor EntryGate): resolveEntryTarget → /start | /variants | /document
  (маршруты и сценарии — docs/routing.md)
row-set listeners (entities/row-set/model/listeners.ts):
  setRowComposition | upsertRow | resyncSet | setContext(regionCode) → syncSetWithComposition → writeSyncedSet
  documentProvider.setCurrent/… → setWithTax + applySetTaxChange по всем сетам
  writeSyncedSet → detectDroppedAcademy → чистка composition.academy
  appActions.setDepartment → rowSet.setContext(serviceDepartment) — средний пакет LT-other (вес 4) открыт сервисному отделу
UI: widgets/price-table (+ features/row-builder, features/composition-editor) → только экшены rowSet
save: DealSendButton → sendDeal (deal-send) → saveSnapshot thunk → serializeV2 → helper.saveSnapshot
      (POST upsert; SnapshotV2 сериализован в колонку rows, детект по schemaVersion)
документы: домен → легаси-payload ТОЛЬКО через `entities/document-payload` (buildDocBody/buildOfferPayload/
      buildDocVariant; code→number — legacy-numbers.util, второе и последнее место после v1-адаптера).
      КП: `entities/offer-document` buildOfferGenerateRequest(state) (одиночное тело) и
      buildOfferMultiGenerateRequest (variants — открытый вариант: КП идёт по одному варианту при любом режиме сделки,
      см. раздел «Варианты комплекта: кто идёт в документы» ниже; он берётся из живого row-set; composition с режимом
      `compare` только при участнике).
      Превью Word (offer-template-word: buildWordPreviewRequest) и PDF-КП (offer-pdf: buildOfferPdfGenerateRequest)
      шлют то же тело плюс необязательные variants и composition (offerVariantsFields) — когда открытый вариант есть.
      offerBlocker(state, 'word' | 'pdf') — общий блокер формирования и превью (offerRequestBlocker — его Word-вариант,
      offerPdfRequestBlocker — PDF): текст, почему КП не собрать (нет сделки/главной строки/шаблона Word/поставщика/
      открытого варианта, который собрать нельзя; стадии вариантов ещё грузятся; участник — selectOfferVariantsPayload,
      кэшированный селектор). Ключ превью PDF — offerPdfRequestKey (по содержимому, без меток времени адаптера).
      Договор: `entities/contract-document` buildSpecificationFormRequest (форма с бэка: общая часть + спецификация,
      тексты поставки резолвит бэк) и buildContractGenerateRequest (bxrq — текущий реквизит bx-rq через toContractBxRq,
      regions — buildDocRegions, LT — buildContractLt c paidPackets); contractRequestBlocker (домен, сделка,
      главная строка, поставщик) — единственное, что останавливает договор. Без реквизита уходит
      emptyContractBxRq, пустые места бэк заполняет прочерками (nullGetter docxtemplater).
      Отчёт о поставке: `entities/supply-report-document` buildSupplyFormRequest / buildSupplyReportGenerateRequest /
      buildInitSupplyRequest (bxDealItems и bxCompanyItems — EntityFormFieldDto по pbx-кодам через buildPbxEntityItems;
      видимые поля формы — visibleSupplyItems с зависимыми группами); заявка RPA — rpaStage.listForType + rpaItem.list
      (buildSupplyRpaFilter; перед записью открытую заявку ищет и проверяет ещё и init-supply на бэке).
      Поля сделки договора и отчёта делят contractDocument.dealFields (initDealDocumentFields).
```

## 4. Инварианты (НЕ ломать; всё покрыто тестами)

1. **Налог поставщика влияет на цену, НО НЕ на лицензионные договоры** —
   правило живёт ТОЛЬКО в `lib/price/tax.util.ts` (`isTaxApplied` для сборки,
   `applyTaxChange` для живых строк; `contract.kind === 'lic'` → цена неизменна).
   `applySetTaxChange` дополнительно пропускает `isFree`-строки.
2. **Цены восстановленного слепка не пересчитываются молча**: `restore` и
   `writeSyncedSet` не матчатся sync-листенером; `setContext` матчится ТОЛЬКО
   с `regionCode` в payload; смена налога идёт трансформацией цен
   (`applySetTaxChange`), а не пересборкой по каталогу. Порядок в
   `restoreSnapshot`: `setContext` ДО `restore`.
3. **Количество, договор и вид доступа едины по сету** (решения владельца 25.12.2026): количество —
   `applySetQuantity`, исключение — `quantityLocked`.
   **Вид доступа** (Интернет / Проксима) в наборе один, его задаёт ведущий товар: главный в «Основном»,
   первый Гарант в наборе «Для сравнения». Поставки товара — `suppliesInSet` (`lib/set/set-contract.util.ts`):
   главному — вид его поставки, первому товару набора для сравнения — любые, остальным товарам и новому
   товару мастера — вид ведущего; новый набор для сравнения — любые. Вид меняют: у «Основного» — шаг
   «Параметры» (`planBuildParamsApply`, `widgets/build-params/lib/build-params-apply.util.ts`), у набора для
   сравнения — его первый товар в карточке; правка другого товара старого набора для сравнения с товарами
   разного вида выравнивает набор по виду первого. Все пути идут через `alignSetToLead`
   (`lib/set/set-access-kind.util.ts`): каждый товар, чей вид не совпадает с видом набора (у «Параметров» —
   с видом черновика, и без главного товара тоже), переводится `supplyForAccessKind`
   (`catalog/lib/compatibility-matrix.ts`) на тот же вид с тем же числом ОД, иначе на ближайшую по числу
   ОД (X-ОД остаётся X-ОД); подбор по числу ОД от порядка каталога не зависит. Стандартная (0 ОД или код
   `internet_std`), Флэш и Локальная в подбор не идут, их ставит только менеджер. Без прежней поставки —
   первая обычная поставка вида по порядку каталога (решение владельца 25.12.2026: обычная 1 ОД,
   «Интернет 1 ОД» и «Проксима 1 ОД»).
   Тем же подбором смена комплекта между линейками сохраняет вид и число ОД (`resolveRefsForComplectChange`).
   Наборы для сравнения «Параметры» не трогают. Старая сборка без главного товара: «Параметры» создают его
   с количеством набора, и он встаёт первым (`upsertRow` ставит новый главный в начало набора).
   Количество при выравнивании общее: каждый товар получает количество ведущего после правила смены
   договора у ведущего (`quantityAfterContractChange`): договор ведущего сменился на многомесячный — у всех
   1, не менялся или стал помесячным — у всех количество ведущего. Уведомление называет товары, у которых
   количество стало другим («количество как у главного товара: 3»). Договор сменился у кого-то, кроме
   ведущего, — в уведомлении он есть (причина «этот договор подходит всем товарам набора»). Селект договора
   набора и договор, подставленный цепочкой в карточке или ОД, идут через `changeSetContract`: при общем
   количестве набора оно и остаётся общим (у всех одно правило от одного договора набора).
   **Договор**: договор, который потянула правка товара (цепочка сброса от поставки или комплекта, новый
   товар мастера), — договор всего набора. Пути: селект договора набора — `changeSetContract`
   (`lib/set/set-contract.util.ts`); правка товара — `changeRowRefsInSet` (карточка на «Ценах», ОД главного
   товара и X-ОД, экран «Комплект», подсказка о подходящем комплекте) и `applyRowToSet` (мастер,
   `features/row-builder/lib/row-builder.util.ts`), оба в `lib/set/set-row-change.util.ts`; смена вида
   доступа — `alignSetToLead`. Договор товара прежний — пишется только он. Новый — всем товарам Гаранта
   набора, всё или ничего: товар без цены или с поставкой, к которой договор не подходит (`rebuildRowWithRefs`
   отказывает по `isCompatible`), оставляет набор прежним целиком. При смене вида доступа договор задаёт
   ведущий цепочкой сброса; подошёл не всем — прежний договор набора (если подходит всем), затем
   помесячный, затем первый общий (уведомление: «этот договор подходит всем товарам набора»).
   Отказ — `setContractFailureMessage` (`lib/set/set-contract-notice.util.ts`): всегда «Договор общий для
   набора: …», товар однозначно (`rowLabelInSet`: при одинаковом комплекте — «главный», «дополнительный»
   или поставка); правка сменила вид доступа товара (вид до и после разный) — подсказка `accessKindHint`:
   у «Основного» — шаг «Параметры», у набора для сравнения — «смените его у первого товара набора».
   Все строки правки пишутся одним действием `upsertSetRows`: слушатель пересборки не видит набор с
   разными договорами или видами доступа. Уведомления — `setChangeNotice` (вид доступа, у кого число ОД
   стало другим, договор).
   **Карточка товара** договора не выбирает: на месте селекта подсказка (`row-card/lib/row-contract-hint.util.ts`);
   у поставок набора нет общего договора — она называет мешающие товары (`contractBlockers`).
   **Мастер добавления** (`builderContractChoice`): договор набора подошёл товару — берётся он; нет — в
   чипах только договоры, подходящие и товару, и набору, выбор «станет договором набора»; у набора нет
   общего договора (новый набор для сравнения, старая сделка) — товар встаёт со своим, набор не
   выравнивается. Новый товар получает количество ведущего товара набора (`planRowAdd`).
   `restore` договоры не выравнивает: в старых сделках они бывают разными и выравниваются первой явной
   сменой договора или вида доступа.
   **Смена договора на многомесячный (`durationMonths > 1`) ставит количество 1, на помесячный
   сохраняет** (решение владельца 25.12.2026) — правило живёт ТОЛЬКО в
   `lib/row/contract-quantity.util.ts` (`quantityAfterContractChange`). Через него идут
   `rebuildRowWithRefs` (выбор договора и цепочки сброса от поставки, комплекта, шага «Параметры»),
   `changeSetContract` (товар, уже стоявший на договоре набора, получает то же количество) и своё
   количество академии «до конца комплекта» (`academyRowFor`). Сервисные строки берут количество
   ведущего товара при пересборке (`syncSetWithComposition`). `restore` правило не вызывает:
   слепок, вариант, избранное и акция поднимаются с сохранённым количеством.
4. **Главный товар (`role: 'main'`) не удаляется**; удаление последнего Гаранта убивает сет.
5. **Сервисные строки — производные от наполнения** (merged composition garant-строк, от ведущей строки) — не редактируй их состав напрямую, меняй composition. Селекты сервисов в карточке (`use-service-row.ts`) именно это и делают: патчат composition ведущей строки. Пакеты LT-other (`composition.ltOther`) — тоже наполнение: строка `lt_other` на каждый собранный пакет (`refs.packetId`), переименование и удаление строки пишутся в composition строки-владельца. Искра: число вхождений (`ltServiceCount`) считается по наполнению и пакетам, в документ идёт подписью.
6. `RowSet.totalPrice` (ручная правка свёрнутого итога) сбрасывается при пересборке, развороте и смене количества.
7. **Поставку резолвить ТОЛЬКО через `resolveSupply(catalog, code)`** (`catalog/lib/custom-od.util.ts`), не `supplies.byCode` — иначе сломается X-ОД (синтетические коды `x_<type>_<n>`, произвольное количество доступов). Цена X-ОД НЕ вычисляется (решение владельца): коэффициент и PROF-прайс берутся у ближайшей справочной поставки того же типа (`referenceSupplyForCustom`: снизу, иначе сверху; std/local/flash не участвуют), строка получает `price.estimated` и бейдж «цена ориентировочная» — менеджер задаёт цену руками (правка снимает признак). Тексты договора/КП для X-ОД собирает бэк из шаблона той же справочной поставки. X-ОД переживает слепок v2 автоматически (код в `refs.supplyCode`).

## 5. Типовые задачи — куда идти

| Задача | Файлы |
|---|---|
| Формула/правило цены | `row-set/lib/price/*` (+ тест в `__tests__/pricing.test.ts`) |
| Правило состава комплекта | `entities/composition/lib/rules/*` (файл на правило); ЭР и пакеты — `er-packets.ts` (вес 0.5 / 1 / 0, один пакет или ровно два у Офиса, развал пакета) |
| Регионы для выбора | `entities/catalog/lib/portal-regions.util.ts` (`inPortal` из init; «Все регионы» — `widgets/build-params/hooks/use-region-field.ts`) |
| Реакция «X случилось → Y» | listeners: row-set — `entities/row-set/model/listeners.ts`; app-уровень — `app/model/listeners/start-store-listeners.ts` |
| Новый блок экрана товаров | под-виджет в `widgets/price-table/<name>/{ui,hooks,index.ts}` (компонент = вёрстка, логика в хуке) |
| Смена комплекта/ОД/договора строки | `row-set/lib/set/set-row-change.util.ts` — правка товара в наборе (договор товара — договор набора); вид доступа набора — `row-set/lib/set/set-access-kind.util.ts` (`alignSetToLead`; «Параметры» — `widgets/build-params/lib/build-params-apply.util.ts`) + `supplyForAccessKind`; пересборка строки — `row-set/lib/row/rebuild-row-refs.util.ts` (+ `catalog/lib/compatibility-matrix.ts` — цепочки сброса, `resolveRefsForBuildParams` для шага «Параметры»); количество при смене договора — `row-set/lib/row/contract-quantity.util.ts`; договор набора — `row-set/lib/set/set-contract.util.ts` |
| Состав комплекта по умолчанию, набор «Максимума» | `composition/lib/default-composition.util.ts`: `defaultCompositionFor(complect, catalog, regionCode)` — единственная точка нового состава (экран «Комплект», мастер строки и карточка на «Ценах», шапка таблицы, шаг «Параметры», быстрый счёт); `keptCompositionFor` — переход с сохранённым составом. У «Максимума» к умолчаниям БД добавляется весь набор `maximumSet` (`composition/lib/maximum-set.util.ts`: платные блоки без библиотек внутри bbb, без `sprom`/`buildspec` и будущей «Беларуси» — список `MAXIMUM_EXCLUDED_BLOCKS`; каждая ЭР отдельно; без бесплатных, пакетов ЭР, LT, СТАР, консалтинга). Добавленные блоки ставят своих бесплатных спутников (`freeCompanionsFor` в `rules/free-companions.ts`), как ручная отметка. Переход на «Максимум» с собранным составом и повторное нажатие на выбранный «Максимум» (`reselectedComplectComposition`, экран «Комплект») — объединение. Тем же набором пользуется подсказка «набор = Максимум» (`universal-fit.ts`) и сравнение «менеджер менял» (`isCompositionCustomized`). Слепки сделок восстанавливаются как сохранены |
| Бесплатный блок, который идёт вместе с платным | `composition/lib/rules/free-companions.ts`, список `FREE_COMPANIONS`: онлайн-архивы за судебной практикой, «Гарант ЧекФарм» (`chekfarm`) за «ГАРАНТ-ИнФарм» (`infarm`). Отметка платного блока по правилам ставит спутника, снятие последнего убирает. `lockedInProf` — у ПРОФ спутник не снять, пока блок в составе; `needsParent` — в списке бесплатных он есть только вместе с блоком (`isInfoblockOffered`, флаг «Отображается» для него не важен) и правкой наполнения не считается (`isCompositionCustomized`). Новая пара — строка в списке, сам бесплатный блок заводят в админке |
| «Максимум. Вся Россия» (код `maximumRussia`) | Флаги по коду — `catalog/lib/complect-rule-flags.ts`: `isMaximumFamilyComplect` (оба «Максимума»), `isMaximumComplect` (обычный), `isMaximumRussiaComplect` (флаг `allRegions`). Все регионы каталога — `composition/lib/all-regions.util.ts`: `withAllRegions` (объединение, регион клиента первым), `hasAllRegions` (признак считается по составу, код комплекта в нём не участвует) и строка `ALL_REGIONS_LEGISLATION`. По `hasAllRegions` одну строку вместо перечня ставят `document-payload/lib/build-complect-groups.ts` (КП, счёт), `contract-document/lib/doc-regions.util.ts` (договор, отчёт о поставке), `deal-send/lib/build-deal-send.util.ts` (поле НПА) и сводка `regions-summary.util.ts`. Номер комплекта для документов и 1С — `complectNumberOf(catalog, code)`: легаси-таблица, для новых кодов `number` из админки |
| Консалтинг: что входит, что печатать | `composition/lib/consalting-level.util.ts`. В наборе одна услуга: `sovex` или `pkpremium` (старшинство `consaltingLevel`), горячая линия есть у всех. Входящее без доплаты — `KComplect.defaults.consalting` (init `codes.consalting`, связь комплекта с инфоблоком группы `consalting` в админке), платный выбор — `Composition.consalting`; строку с ценой даёт только он (`sync-set`). Документы и поле смарта печатают `printedConsalting`, «Итог» — `currentConsalting`, оба селекта — `consaltingChoice`. У набора из нескольких комплектов передаются все их коды (`setComplectCodes`) |
| Кнопка «Очистить» / «Вернуть» | Действие `clearFilling` — `composition/lib/rules/clear-filling.ts` (что остаётся: `noChanged`, обязательное комплекта, LT, СТАР, консалтинг, академия; у ПРОФ действие состав не меняет). Кнопка и возврат — `features/composition-editor`: `hooks/use-clear-filling.ts`, `lib/clear-filling.util.ts` (возврат доступен, пока в строке лежит тот же объект состава, который записала очистка) |
| Новый экран / маршрут | `processes/konstructor/lib/routes.ts` (путь) → виджет-экран в `widgets/<name>` → тонкий `app/(shell)/…/page.tsx`; карта — `docs/routing.md` |
| Работа со слепками | `entities/snapshot` (parse-v1/map-v1/serialize-v2; API — только `lib/api/snapshot-helper.ts`) |
| X-ОД (произвольное кол-во доступов) | `catalog/lib/custom-od.util.ts` (домен) + `features/custom-od` (OdSelect) |
| UF-поля Bitrix для deal-send | `portal.*.bitrixfields`, поиск по `code` (B4; паттерн — event-sales `EventCompanyThunk`) |

## 6. Тесты и фикстуры

- `pnpm test` (vitest, 120). Ядро тестируется на реальном дампе
  `entities/catalog/lib/__fixtures__/oldinit.json` (только тесты, через from-oldinit.ts;
  в рантайме фикстура не используется — дамп разный у порталов).
- Слепок-фикстура: `entities/snapshot/lib/__fixtures__/legacy-deal.v1.json`
  (реальная прод-запись deal 129487 gsr.bitrix24.ru; она же залита в локальную БД бэка).
- Интеграционный restore-тест — МИНИ-стор (полный store в node нельзя: next/font
  в offer-template UI); листенеры row-set реиспользуются как есть.

## 7. Dev-консоль браузера (`window.store`)

Вне прод-фрейма стор доступен в консоли (`App.tsx` выставляет `window.store`).
Redux DevTools-расширение тоже работает (RTK включает его в dev по умолчанию).
Рецепты (замена легаси-обращений):

```js
store.getState()                                     // весь стор
const s = store.getState();

// бывш. state.rows.sets.general[0]
s.rowSet.general
// бывш. products.current / строка id===0 («текущий продукт»)
s.rowSet.general.rows.find(r => r.role === 'main')
// наполнение текущего комплекта (бывш. state.currentComplect)
s.rowSet.general.rows.find(r => r.role === 'main')?.composition
// альтернативы (бывш. sets.alternative)
s.rowSet.alternative
// регион/налог (бывш. global + провайдер)
s.rowSet.context
// справочники и прайсы (бывш. initialData + state.price)
s.catalog.catalog
s.catalog.catalog.prices.items.filter(p => p.complectCode === 'buh')
// статус вспоминания/сохранения
s.snapshot

// живой диспатч из консоли (эшены реэкспортированы не в window —
// проще через Redux DevTools → Dispatch)
```

## 8. API-пакет

`@workspace/nest-konstructor-api`: `pnpm generate` = orval + автосборка барреля
(`scripts/build-generated-index.mjs`) — руками `generated/index.ts` не трогать.
Импорт пакета — ТОЛЬКО в `lib/api/*-helper.ts` слайсов (catalog-helper, snapshot-helper).
База URL: `NEXT_PUBLIC_KONSTRUCTOR_API_URL` (пусто = `http://localhost:3007/`).

## Legal Tech

План и решения: `docs/legal-tech.tasks.md`. Код: `entities/composition/lib/rules/lt/`.

- Состав хранит прежние поля `lt`, `ltInPacket`, `ltOther`, поэтому слепки читаются без миграции. Читать их напрямую
  для подбора пакета нельзя: единая точка — `describeLtPackets(composition, ctx)`, её используют редактор, строки цен,
  договор, сделка и сводка.
- Лимит бесплатных — вес LT, привязанного к комплекту в админке (`ltFreeLimit`). В `COMPLECT_RULE_FLAGS` только
  исключения: `pinnedLt`, `ltDefaultsPaid`.
- Пакет бесплатной части ищется по лимиту (без лимита по набранному весу). Не нашёлся — `validateLt` даёт
  предупреждение `lt/free-nonstandard` (текст `ltNonstandardFreeText`, условие `isLtFreeNonstandard`),
  блокировки нет: бывают акции с нестандартными пакетами. Бэк для легаси-фронта (init-form отчёта о поставке,
  `legacyFreeLt`) в этом случае ставит вместо названия пакета «собран нестандартно (вес N, пакета такого веса
  нет)»; новый фронт ставит ту же пометку (`ltNonstandardFreeTitle`) только во внутренние документы:
  `buildContractLt(…, 'internal')` — `lt` наборов отчёта и заявки (`supply-variants.ts`) и пункт
  `specification_lt_free` спецификации (`withInternalFreeLt` в `supply-report-document`). Договор и КП идут
  с пустым названием. В UI: тост (`build-summary/hooks/use-summary-warning-toast.ts`, раз на текст за сессию) и
  подсказка, которая открывается сама (`shared/ui/AutoHint`), у строки пакетов наполнения
  (`describeLtPacketLines(…).hint`) и у строки «Legal Tech» сводки (`SummaryFact.hint`).
- Тесты правил LT идут на `catalog/lib/__fixtures__/init-v2.live.json`, срезе настоящего init. На `oldinit.json`
  сервисы есть всегда, поэтому он не показывает поломки данных init.
- В документ доп. пакет идёт, только если у него есть строка в наборе (`docComposition`).
- Спецификация договора устаревает при изменении сборки (`formStale`, те же действия набора строк, что у превью,
  включая раскладку слепка) и типа клиента. Открытый экран договора перечитывает её сам (`formRevision`, см. ниже), отчёт о
  поставке перезапросит при входе, а без изменений сохранит ручные правки менеджера.
  Смена режима вариантов спецификацию не трогает: сбрасываются только готовые результаты договора и отчёта (см. ниже).
- Участник документа, которого собрать нельзя (слепок не читается, нет главной строки, договора или поставки),
  не выпадает молча: `buildVariantEntries` возвращает его в `skipped`, `offerRequestBlocker`, `contractGenerateBlocker`,
  `supplyReportBlocker` и `dealProductRowsBlocker` блокируют формирование или запись и называют вариант.

## Передача в отдел сервиса без заявки RPA (28.12.2026)

Облегчённый режим поставки: отчёт → окно → сервисная сделка. Включается настройкой портала
`supply_light_handover_enabled` (`appSettings.config.lightHandoverEnabled`), работает только у отдела продаж.

- **Кто решает, какой режим:** `selectIsLightHandover` (`entities/supply-report-document/model/light-handover.selectors.ts`).
  При нём `generateSupplyReport` не зовёт `init-supply`, а `selectHandoverReportFile` отдаёт адрес готового файла отчёта.
  Нет файла — нет и передачи.
- **Окно:** `features/service-handover`. Фазы и ответы менеджера ведёт `handoverDialogReducer`
  (`loading → form → sending → done`, отказ загрузки — `failed`), запросы — `entities/service-handover`
  (`prepare` и передача). Менеджера ОС выбирает штатное окно Битрикса: `selectUser` в `@workspace/bitrix`.
- **Повтор без второй сделки:** `operationId` создаётся один раз на открытое окно и уходит с каждой попыткой.
  Бэк помечает им созданную сделку (`ORIGINATOR_ID` + `ORIGIN_ID`) и при повторе находит её. Сам фронт запрос не
  повторяет: решает менеджер, введённое в окне остаётся.
- **Обновить или создать:** `prepare` отдаёт открытую сервисную сделку и причину находки (`matchedBy`). `link` — сделка
  этой же продажи, по умолчанию «обновить»; `company` — может быть от другой поставки, по умолчанию «создать».
  С передачей уходит `knownServiceDealId` — сделка, которую видел менеджер. Бэк ищет ещё раз и при другой находке отвечает
  409 с её номером. Поиск при открытии не удался — `isServiceDealCheckFailed`, окно предупреждает.
- **Уход в сделку:** `runDocumentToDeal(…, { stay: true })` оставляет на экране, пока окно открыто; «Готово» зовёт
  `openDealPage`.
- **Запрос:** `buildHandoverRequest` = `buildInitSupplyRequest` + ответы окна. Типы ответа описаны руками в
  `entities/service-handover/model/types.ts`, запрос идёт через `customAxios`: после генерации клиента с прода меняются
  только импорт и вызов в `lib/api`.

## Строгость предупреждений о составе (28.12.2026)

Нарушение состава (`RuleViolation`) получает цвет и право закрыть шаги в одном месте:
`entities/composition/lib/alert-level.util.ts`.

- **Уровни нарушения:** `error` — действие отклонено, красный всегда; `advice` — совет, жёлтый всегда
  (`lt/free-under-limit`, `lt/free-nonstandard`); `warning` — по строгости своей группы. Группа берётся из кода:
  `lt/…` и `lt-other/…` — Legal Tech, остальное — наполнение. Новому правилу достаточно кода с нужным началом.
- **Строгость:** `warnings | errors | block`. Портальная задана на отдел (`appSettings.config.alertLevels`, ключи
  `alert_level_{filling,lt}_{sales,service}`), личная лежит в `compositionView.settings.alerts` вместе с видом
  наполнения (та же запись AppCache, лишнего запроса на старте нет). Личная сильнее; `null` — как на портале.
- **Почему портальная копируется в `compositionView.portalAlerts`:** редактор наполнения работает и в публичной версии,
  где слайса `appSettings` нет. Копию кладёт `setupAlertLevelsListener` (слой app): он слушает и настройки, и отдел
  сделки, порядок прихода не важен. В публичной версии остаются обычные предупреждения.
- **Список ошибок сборки:** `findBuildErrors` (`entities/row-set/lib/set/build-errors.util.ts`) обходит составы всех
  Гарантов, селектор `selectBuildErrors` (`features/build-errors`) считает его один раз на «Итог», карточки и шаги. При
  строгости «предупреждения» в обеих группах обход не запускается. Платный Legal Tech проверяется по общему пакету
  набора (`paidLtPacket`), ошибка стоит у товара, в чьём наполнении он лежит (`paidLtOwner`).
- **Где исправляют (`BuildError.fixedOn`):** наполнение главного товара — на «Комплекте»; академия под срок и
  остальные товары — на «Ценах». К «Ценам» не пускают только ошибки `complect`, иначе исправить остальное было бы негде.
- **Закрытые шаги:** `stepsLockedByErrors` закрывает только шаги впереди текущего; подключено в `FrameFlowLayout`
  (`useFrameFlowSteps`) и в узкой полосе `FocusHeader`: она стоит вне рамки шагов. Экспресс-счёт и публичная версия
  собирают свои рамки шагов и этого замка не получают. «Без правил» (`composition.mode === 'free'`) шаги не закрывает.
- **Экран документов:** туда попадают и мимо шагов (вход в сделку, вариант, избранное), поэтому плитки закрывает
  `useClosedDocuments`, а форму счёта — `selectIsInvoiceClosedByErrors`. Быстрый счёт (`compositionReviewed === false`)
  открыт: наполнение по умолчанию у большинства комплектов ПРОФ до эталона не добирает.
- **Красный с локатором:** `shared/ui/AlertRadar` — точка с расходящимися кольцами, цвет берёт у текста. При
  «уменьшить движение» в системе остаётся одна точка.

## Варианты комплекта: кто идёт в документы (23.11.2026)

- КП делают по одному варианту. Word-КП, PDF-КП и оба превью всегда идут по открытому варианту, настройка сделки
  `composition.mode` на КП не влияет вовсе. Открытого варианта нет или он закрыт — КП идёт по живому состоянию, как у
  сделки без вариантов. В запросе КП настройки сделки уходят с режимом `compare` при любом выбранном режиме
  (`selectOfferComposition`), поэтому тело запроса и ключ превью от смены режима не меняются.
- Режим живёт на экранах договора и отчёта о поставке: общий компонент `ComplectModeSelect`
  (`features/complect-mode-select`, поле «Варианты в договоре и отчёте») стоит на обоих экранах и пишет одну настройку
  сделки, смена на одном экране видна на другом. Запись идёт thunk `saveComplectComposition`. Выбор показывается,
  когда незакрытых вариантов два и больше (`selectComplectModeView`); пока стадии грузятся, он скрыт.
- Значения режима на бэке прежние, меняется смысл: `compare` — «Только открытый вариант», `single_contract` — «Все
  варианты одним договором», `multi_contract` — «Все варианты, каждому свой договор». Режим управляет договором
  (единицы договора), отчётом о поставке, заявкой на поставку (init-supply) и товарами сделки при отправке в сделку
  (deal-send). «Все варианты одним договором» доступно, только когда у всех незакрытых вариантов один тип договора
  (`getVariantContractCode`, `isSingleContractAllowed`): недоступный пункт отключён, причина написана под выбором.
  Сравнивать варианты между собой в одном КП не нужно: для сравнения служат «наборы для сравнения» внутри варианта,
  поэтому `offer.showAlternatives` при каждом сохранении настроек пишется `false` (`mergeComposition`).
- Участники — `selectParticipants(variants, stageOf, mode, openVariantSmartId)` (`entities/complect-variant/lib/participants.ts`):
  - «Только открытый вариант»: единственный участник открытый вариант (`state.complectVariant.openVariantSmartId`), если
    он есть в списке и не закрыт; открытого варианта нет или он закрыт — участников нет, документы идут по живому
    состоянию, как у сделки без вариантов;
  - «Все варианты»: все незакрытые варианты, черновики тоже;
  - закрытые (финальные стадии: Успех, Отклонён, Не состоялся) не участвуют ни в одном режиме. Остальные стадии
    элемента смарта (Черновик, Текущий, В мердже, КП, Счёт, Договор, Поставка, Согласование) служебная пометка хода
    работы и на участие не влияют; менеджер двигает их в Битриксе свободно;
  - открыт отклонённый вариант (решение владельца 01.01.2027): сборку с экрана взять нельзя, пока его не вернут.
    `rejectedVariantBlocker` закрывает КП, «3 КП» и счёт, `rejectedSaleBlocker` договор, отчёт о поставке и товары
    сделки (кроме случая, когда два и больше незакрытых варианта продаются без него). Превью КП доступно. Переход к
    документам пишет такую сборку только в слепок (`saveDealIfChanged`).
- Входов участников два, и из имени ясно, чей каждый (`ComplectVariantSlice`, оба кэшируются):
  - `selectOfferVariantParticipants` для КП: режим в селектор не входит, это `selectParticipants` с режимом `compare`
    (`selectOfferParticipants`). Вход сборки `selectOfferVariantsInput` и `selectOfferVariantsPayload` (`offer-document`)
    читают Word-КП (generate-multi), PDF-КП, оба превью и `offerBlocker`;
  - `selectModeVariantParticipants` для документов по режиму. Вход `selectModeVariantsInput` читают единицы договора
    (`selectContractUnits`) и товары сделки (`selectDealProductRows`, `buildDealProductRows`); отчёт о поставке и заявка
    берут готовые единицы. Правило у всех одно: участников два и больше — каждый участник, меньше — сборка на экране.
  Запись товаров в элемент смарта варианта (`writeVariantProductRows`) участников не читает: она пишет строки одного,
  сохраняемого варианта.
- Проданные наборы в отчёте о поставке и заявке (31.12.2026) собирает
  `entities/supply-report-document/lib/supply-variants.ts`: единицы `selectContractUnits`, а без них сборка на экране
  (`variantSmartId` её варианта, если он участник, иначе `null` и пустое название). Строки набора идут построчно,
  разделы комплектов (`complects` с `rowIndex`) даёт `buildContractVariantCore`, к каждому дописан свой `lt`: бэк
  печатает наполнение каждого комплекта отдельно. `supplyVariantsOf` читает заявка, `reportVariantsOf` отчёт. Сборка на
  экране идёт набором, когда полей запроса мало: комплектов в ней два и больше или спецификация не прочитана; заявке набор
  нужен ещё и ради ссылки на вариант. В заявку уходит и `compositionMode`.
- Спецификация набора (`supply-specification.ts`): форма его единицы, если её завёл экран договора, у открытого варианта
  запасным путём живая форма. Карточка «Спецификация» экрана отчёта (`SupplySpecificationCard`) показывает и правит ту же
  форму (`openSpecificationFormOf`). Устаревшая форма (`idle`) не уходит: без поля бэк соберёт спецификацию из набора.
- Варианты и кнопка отчёта. Останавливают (`supplyReportBlocker`, и без галки «Запустить процесс поставки»): список или
  стадии грузятся, участника собрать нельзя, список не загрузился, а варианты продаются вместе или режим сделки неизвестен
  (`selectIsSaleUnknown`, см. «Загрузка списка» ниже). Предупреждают (`selectReportVariantsNote`): заявка уйдёт без ссылки
  на открытый вариант, сборка на экране не участвует в продаже. Новый вариант заводит само нажатие; не завёлся — отчёт на
  все варианты не собирается (`newVariantBlocker`). Записи ленты заявки и их метки описаны на бэке:
  `supply/init-supply/README.md`.
- Устаревание. Превью КП устаревает от действий из `isOfferPreviewStaleAction` и от `setComposition`, если в настройках
  изменилось то, что уходит в КП (открытый вариант, печать КП): `isOfferPreviewStale` сравнивает настройки до и после
  через `isSameOfferComposition`, режим в сравнение не входит. Результаты договора (живой и единиц) и отчёта о
  поставке сбрасываются при смене режима: слушатель `setupModeStaleListener` по `isComplectModeChanged` вызывает
  `contractDocumentActions.generateStale` и `supplyReportActions.generateStale` (готовый документ и прежняя ошибка
  проверки уходят, идущее формирование и введённые значения остаются).
- Первый вариант заводится сам: слушатель на `saveDone` зовёт `ensureFirstVariant` (`start-store-listeners.ts`,
  `setupFirstVariantListener`). Условия — `shouldCreateVariantOnSave`: есть смарт и сделка, список вариантов загружен
  (`status: ready`), нет занятости, в сборке есть главная строка, открытого варианта нет, а вариантов нет либо стоит
  признак `isNewVariantPending`. Название — `buildVariantTitle` («Комплект · Поставка» главной строки, при совпадении
  «(2)», запасное «Вариант N»). Повторные `saveDone` (кнопка, «Далее» в фоне, генерация документов и сам
  `createComplectVariant`, который кончается `saveSnapshot`) защищены флагом на время создания, открытым указателем и
  непустым списком; сбой создания кладёт ошибку в слайс, `saveSnapshot` не зовётся, цикла нет.
- «Новый вариант» (`startNewVariant`): `syncOpenComplectVariant` (сбой останавливает и оставляет всё на месте) → указатель
  и настройка сделки сбрасываются → `rowSetActions.resetBuildKeepContext` (регион, налог, сервисный отдел остаются, в
  отличие от `reset`) → `isNewVariantPending`. Подтверждение перед сбросом — `resolveNewVariantConfirm`
  (`features/complect-variant-select`, `useNewVariant`): спрашивает, если в сборке есть правки сверх записи открытого
  варианта или открытого варианта нет, а строки есть. Кнопка в шапке (`widgets/app-shell`) и на `/variants`; в компании
  без сделки и на портале без смарта её и панели нет (`selectVariantsAvailable`).
- Загрузка списка (31.12.2026) — `entities/complect-variant/model/variants-loading.thunk.ts`. Слепки и настройки сделки
  лежат в нашей базе: быстрый отказ повторяется (`withAttempts`), ответа ждём не дольше 20 секунд. Элементы Битрикса идут
  рядом без предела: поздний ответ тоже пригодится. Список не пришёл, а настройки пришли — режим сделки берётся из них.
  `composition: null` до первого чтения настроек значит «неизвестно», после него «не заданы»: их различает
  `isCompositionRead`. Ещё раз список загружают «К сделке» (`reloadFailedVariants`), кнопка на `/variants`, ⟳ и сохранение
  сделки; ответ прежней загрузки, пришедший после начала новой, отбрасывается.
- Известно ли, что продаётся, говорят `selectIsSaleUnknown` (список не загрузился) и `selectIsSaleLoading` (ещё грузится)
  из `sale.selectors.ts`. Оба молчат, когда режим прочитан и это «Только открытый вариант»: такой сделке список не нужен.
  По ним закрыты товары сделки (`dealProductRowsBlocker`) и отчёт, а договор при неизвестном режиме идёт по открытой сборке с
  предупреждением. `sendDeal` при них показывает «идёт отправка», дожидается загрузки или начинает её заново
  (`ensureSaleKnown`, стадий Битрикса ждёт до 20 секунд, не дождался — следующий вызов запросит их заново) и решает по
  свежему состоянию. Варианты нашлись только сейчас, продаются вместе, и открытого среди них нет — отказ
  `lateVariantsBlocker`: менеджер их ещё не видел.
- Документ (`runDocumentToDeal`) ждёт ту же загрузку, потом до 8 секунд ответа бэка на отправку
  (`saveDealBeforeDocument`). Сделка не записалась (`selectIsDealNotSaved`) — документ выдаётся, но окно в сделку не
  уходит: причина и «Пересохранить» остаются на экране (`DealSaveFailureNotice`).
- Вход (`processes/konstructor`): `selectEntryAutoOpenVariantId` берёт кандидата (`pickEntryCandidate`: подсказка или вариант
  ровно один) и сравнивает его запись с живой сборкой (`buildOfRecord` + `isSameBuild`: регион и строки, без ключей строк).
  `useEntryGate` при совпадении диспатчит `autoOpenVariant` (указатель и `composition.openVariantSmartId` в сторе,
  признак `autoOpenedVariantSmartId`) и ведёт на `/document`, только если указатель отличается от текущего. Запросов на
  входе нет, стадии вход не ждёт; ждёт он поставщиков документов (их запрос уже идёт): `provider-tax.listener` меняет цены
  после раскладки слепка, и решение о совпадении принимается после этого. В отделе сервиса ждёт ещё список периодов (уходит вместе
  с вариантами): без него не видно, какие варианты принадлежат следующему. Слушатель
  `setupAutoOpenedVariantClosedListener` по приходу стадий снимает автооткрытый вариант, если он закрыт (`autoCloseVariant`
  + тост «Вариант «X» закрыт: выберите вариант»); явно открытый вариант не трогается.
- Автосоздание идёт лёгким путём (`createVariant`, режим `auto`): `createItem` → `saveRecord` → указатель и настройка →
  локальное добавление записи и элемента (`addCreatedVariant`, список остаётся `ready`) → товарные строки. Без
  `fetchComplectVariants` и без `saveSnapshot`. Элемент без записи после сбоя хранится в `orphanItem` и берётся повторно;
  элемент сделки без записи среди загруженных усыновляется. `ensureFirstVariant` — single-flight; `runDocumentToDeal`
  вызывает его перед задачей, слушатель `saveDone` при `app.busy` ничего не запускает; слушатель на
  `complectVariantActions.loaded` догоняет сделку, созданную из компании. В следующем периоде отдела сервиса
  сам вариант не заводится (сборка периода и без него лежит в слепке), «Новый вариант» создаёт как обычно; сохранение одного черновика документа (`variantsWrittenByCaller`) вариант тоже не заводит. Сбой автосоздания показывается тостом (`notice` + `useVariantsNotice` в шапке).
- Панель вариантов на «Ценах» (`features/complect-variant-select`) переключает варианты и режим не выбирает: «Редактировать» /
  «Закрыть», «Отклонить» (любой незакрытый вариант), «Вернуть» (только отклонённый, ставит «Черновик»), «Удалить»,
  «Создать копию варианта» (явное копирование текущей сборки). Селекта режима и бейджа «В документах» в ней нет. Кнопки «Сделать текущим» тоже нет.
- Единицы договора и товары сделки по-прежнему появляются только в режимах «Все варианты» при двух и более участниках.
- Подсказки «В КП войдут варианты: …» нет: участник КП один, открытый вариант, и он помечен «Сейчас редактируется».

## Академия

- Выбор живёт в `composition.academy` ведущего Гаранта набора, но правится на шаге цен:
  `features/academy-picker` (кнопка у набора, список пакетов под срок). В редакторе наполнения академии нет:
  она зависит от количества, которого там не видно.
- Срок сделки набора: `setTermMonths(set, catalog)` = количество ведущего Гаранта × `contract.durationMonths`
  (легаси `useAcademy`: quantity × contractCoefficient). Подходящие пакеты — `academyPackagesFor(catalog, termMonths)`.
- Правило `rules/academy.ts` получает `ctx.termMonths`: неподходящий пакет нельзя выбрать (error), уже выбранный
  подсвечивается (warning). Выбор остаётся в составе; строку даёт `academyRowFor`, только когда срок совпал.
  Легаси убирал пакет и возвращал из памяти экрана, здесь память — само наполнение.
- Смена количества (`editRowCommercial`/`editTotalCommercial` с `kind: 'quantity'`) → `setupAcademyTermListener` →
  `syncAcademyRow`: пересобирается только строка академии, остальные строки и ручные правки цен не трогаются.
- Сервисные строки при пересборке получают количество набора (`quantity: lead.price.quantity`), пакет академии
  «до конца комплекта» живёт со своим (`quantityLocked`); смена договора ведущей строки проводит его через
  `quantityAfterContractChange` (многомесячный договор ставит 1).
- В документы академия идёт только со строкой: `docComposition` обнуляет `academy` без строки `academy` в наборе.

## Виды наполнения

Вид по умолчанию — `classic` (две колонки, блоки сверху вниз). Исходное состояние категорий задаёт вид
(`useCompositionSections(..., defaultOpen)`): «Классика» раскрыта, «Карточки» свёрнуты; ручные переключения
хранятся вместе с видом, для которого их делали, и сбрасываются при смене вида.
Вес в «Плотно» рисуется точками до пяти, больший показывается числом (`fitsWeightDots`): у «Вся Россия» регионы весят 45.
Название пункта все виды берут из `compositionItemProps`: у регионального блока оно зависит от регионов состава.

Бесплатные блоки (29.11.2026): группа каталога с `type: 'free'` («Без дополнительной оплаты») идёт в редакторе отдельной
категорией во всех видах (`SectionKind` `freeBlock`, действие `toggleFreeBlock`); названием служит имя группы, без группы
категории нет. Веса у блоков нет: ни метки, ни суммы категории, комплект она не утяжеляет. Закрытость и подпись блока считает
чистая `describeFreeBlock` (`lib/free-block-info.util.ts`) по составу: блоки выбранного консалтинга (`bcaonsalting`,
`twoconsalting`, `orallyconsalting`) отмечены, закрыты и подписаны «входит в Правовой консалтинг» или «входит в Советы
экспертов»; «2 заключения» и «устные консультации» без консалтинга закрыты («только с консалтингом»); в free-режиме закрытых
блоков нет. Бесплатные ЭР из группы ЭР в выбор по-прежнему не попадают. «Гарант ЧекФарм» (30.12.2026) появляется в категории
вместе с «ГАРАНТ-ИнФарм»: `rules/free-companions.ts`. В админке у него «Отображается» = нет, чтобы прежняя версия
конструктора его не показывала.

## PDF-КП: страницы и переносы

Бэк: `back/apps/konstructor/src/offer-pdf`. Текст меряет сам react-pdf по метрикам PT Sans и режет
страницы по измеренным высотам, поэтому подсчёт строк «по символам», как в старом PHP, не нужен. Что
добавлено поверх движка:

- `lib/pdf-layout.ts`: рендер с деревом раскладки (`renderPdfWithLayout`), измерение шапки и подвала
  (`measurePageChrome`) и подбор полей страницы (`fitPageFrame`). Fixed-блоки текст не раздвигают, поэтому
  `OfferPdfRenderService` рисует документ второй раз с полями под длинные реквизиты или контакты менеджера.
- Таблица цен: шапка вместе с первой строкой, у последней строки `minPresenceAhead` под итог. Заголовки
  разделов — `minPresenceAhead`, строки и пункты — `wrap={false}`.
- Текст с render-пропом (номер страницы) в fixed-подвале получает явную высоту: иначе Yoga даёт ему тысячи
  пунктов, подвал уезжает за верх листа, его линия не печатается.
- Проверка: `npm run offer-pdf:audit` в `back` — рендер десяти крайних сценариев (`dev/layout-audit.scenarios.ts`)
  и аудит координат (`dev/layout-audit.ts`): наезд на шапку/подвал, выход за поля, заголовок последним на
  странице. PDF-файлы складываются в `--out`, смотреть глазами после правок шаблона.

## PDF-КП: наполнение наборов для сравнения (23.11.2026)

Бэк печатает у наборов для сравнения только цены, наполнение берёт общее. Настройка «Наполнение наборов для
сравнения» добавляет блок с наполнением каждого набора: бэк принимает необязательное поле `alternativeComplects`
(массив `{ setNumber, title, complects }`) у КП и у участника-варианта.

- Настройка — `prefs.settings.alternativeComplects` (`entities/offer-pdf`), по умолчанию выключена. Хранится
  как остальные настройки PDF: слепок сделки и варианта, избранное, последний выбор менеджера (браузер и app_cache);
  разбор — `normalizeOfferPdfStyle`, записи без поля читаются как выключенное. Переключатель
  `OfferPdfAlternativeComplects` виден, когда в сделке есть набор для сравнения с наполнением
  (`hasAlternativeComplects(rowSet.alternative)`); иначе скрыт и поле в запрос не идёт.
- Данные: `buildAlternativeComplects(catalog, alternative)` (`entities/document-payload`) даёт запись на набор с
  наполнением. Разделы комплектов набора строит `buildSetComplectSections`, та же функция, что разделы общего
  набора (`buildComplectSections` добавляет к ней порог «два комплекта и больше»; у набора для сравнения порога
  нет, раздел есть и у одного комплекта). Набор без комплекта с наполнением в массив не попадает.
- Номер и заголовок. Бэк связывает строки таблицы цен и наполнение набора по номеру и со строками их не сверяет.
  `setNumber` равен позиции набора в `rowSet.alternative` плюс один (`alternativeSetNumber`, `doc-set-numbers.ts`).
  Та же формула даёт `setId` строк в `toDocRows` и `toDocRowSets`. `title` равен «Набор N»
  (`alternativeSetTitle`): так бэк подписывает набор в таблице цен по `setId`. Пропущенный набор номера других
  не сдвигает.
- Запрос: `buildOfferPdfGenerateRequest` кладёт поле на верхний уровень и участнику-варианту (бэк берёт у участника
  только его собственное наполнение, `withVariant`). Наборы живые: открытый вариант собран из живого состояния
  (`entry.alternative`), как остальное тело документа. Выключено или наполнения нет — поля нет. Ключ превью
  (`offerPdfRequestKey`) включает поле, поэтому переключатель пересобирает превью.
- Word. Word-шаблоны блок не печатают (бэк отдаёт `AlternativeComplectSections` и `IsAlternativeComplects`, а
  docx-шаблоны правит владелец). Выбор формата — одна точка, `ALTERNATIVE_COMPLECTS_FORMATS`
  (`entities/offer-document/lib/offer-alternative-complects.ts`): `{ word: false, pdf: true }`. Word-запросы уже
  собирают поле через `alternativeComplectsFields` и берут настройку из настроек PDF-КП, поэтому включение Word
  сводится к `word: true`.
- Тип поля описан руками в `document-payload/model/dto.ts` (`DocComplectsFields`); после `pnpm run generate` это
  расширение убирается.

## PDF-КП: таблица сравнения двух комплектов (30.12.2026)

Настройка «Таблица сравнения комплектов» печатает перед описанием наполнения таблицу: блоки двух наполнений друг
напротив друга по разделам, ячейка комплекта без блока закрашена серым, под составом строка «Стоимость». Бэк
принимает необязательное поле `complectsComparison` (ровно две стороны `{ title, supplyName?, complect, total? }`) у
КП и у участника-варианта и сам сопоставляет блоки по коду.

- Настройка — `prefs.settings.complectsComparison` (`entities/offer-pdf`), по умолчанию выключена, хранится как
  остальные настройки PDF; записи без поля читаются как выключенное.
- Что с чем сравнивать решает `selectComparisonPair` (`entities/offer-document`). Пара есть в двух случаях: в сборке
  один набор для сравнения (`kind: 'set'`), либо таких наборов нет, а незакрытых вариантов ровно два и у второго
  тоже только общий набор (`kind: 'variant'`). Наполнение должно быть у обеих сторон. Пары нет — переключателя нет и
  поля в запрос не идут.
- Второй вариант берётся из своего слепка (`buildVariantEntries`, налог по выбранному поставщику) и приводится к виду
  набора для сравнения. Слепок разбирается при смене записи, каталога или налога, правка строк его не перечитывает.
- Стороны строит `buildComplectsComparison` (`entities/document-payload`): название — имена комплектов набора через
  « + », поставка ведущей строки, наполнение всего набора, итог — строка «Итого» набора.
- Пакеты энциклопедий (`comparableCompositions`): пакет, который есть у обеих сторон, остаётся строкой-пакетом,
  остальные раскрыты по энциклопедиям. Так пакет одной стороны и отдельная энциклопедия другой встают в одну строку.
- Запрос (`offerPdfComparisonFields`): `complectsComparison` и `alternativeComplects` со вторым комплектом, поэтому под
  таблицей печатается наполнение каждого; переключатель «Наполнение наборов для сравнения» в это время скрыт. У
  `kind: 'variant'` второй вариант добавляется в `rows` и `sets` этого КП набором для сравнения: цена и наполнение
  печатаются обычным путём. Поля одинаковые у КП и у участника-варианта. Счёт это не меняет: вопрос «счета на все
  товары» смотрит на наборы самой сборки.
- Word поле пока не шлёт; данные таблицы бэк отдаёт шаблону в `ComplectsComparison`.
- Тип поля описан руками в `document-payload/model/dto.ts` (`DocComparisonSide`, `DocComplectsFields`).

## PDF-КП: картинки в тексте (30.12.2026)

Картинка записана в тексте тегом `[подарок]`: он лежит в `salePhrase`, `letter.appeal` и `letter.text` обычной
строкой, поэтому слепок сделки, избранное и последний выбор менеджера хранят его без изменений. На месте тега
картинку печатает бэк (`back/apps/konstructor/src/offer-pdf/pictures`), фронт разметку не разбирает.

- Список картинок: `GET offer-pdf/pictures` → `{ code, word, tag, image }`, `image` — data URL той же картинки, что
  печатается в КП. Запрос уходит при первом открытии окна и живёт до закрытия вкладки (`lib/text-pictures-cache.ts`),
  на старте экрана его нет. Ручка описана руками в `offerPdfApi.listPictures` и `OfferPdfTextPicture`: после
  `pnpm run generate` — функция и тип клиента.
- Поле с кнопкой — `PictureTextField` (`ui/text-pictures`): однострочное или многострочное (`rows`). Тег встаёт на место
  курсора (`insertPictureTag`), окно закрывается, фокус возвращается в поле за тег. В поле ещё не заходили — тег
  встаёт в конец текста.
- Картинка, чей тег не помещается в лимит поля, в окне закрыта (`pictureTagFits`).
- Общие для списков куски: `cachedRequest` (запрос один раз за вкладку, неудача не запоминается) и `useCachedList`; на
  них же стоит список стилей.

## КП без сопроводительного письма (27.11.2026)

Менеджер может отключить письмо совсем. Решение владельца: без письма печать и подпись поставщика, что стоят
под ним, тоже пропадают.

- Флаг — `prefs.settings.withLetter` (`entities/offer-pdf`), по умолчанию включён. Хранится как остальные настройки
  PDF: слепок сделки и варианта, избранное, последний выбор менеджера; разбор — `normalizeOfferPdfStyle`, записи
  без поля читаются как «с письмом».
- PDF-запрос: `settings.withLetter`. Выключено: письма и подписи в документе нет, текст письма в запрос не уходит
  (в состоянии он остаётся до включения). У стиля, где письмо стоит на промо-странице (`moderne`), страница не печатается.
  Бэк: `offerDocumentPages`, `offerSectionOrder` (`templates/kit/document/document.util.ts`).
- Word-запрос (одиночный, generate-multi, превью): поле верхнего уровня `withLetter`, оно есть только при `false`
  (`offerLetterFields`, `entities/offer-document/lib/offer-letter.ts`). Тип поля описан руками (`OfferLetterFields`),
  после `pnpm run generate` расширение убирается. Бэк отдаёт Word-шаблону метку `WithLetter` (всегда, по умолчанию
  `true`): письмо и подпись исчезают у шаблонов, где они обёрнуты условным блоком `{#WithLetter}…{/WithLetter}`.
  Текст письма и подпись лежат в самом .docx, поэтому шаблон без такого блока печатает их при любом значении.
- Превью Word устаревает от переключателя (`isOfferLetterToggleAction`, `app/lib/stale-actions.ts`).
- UI: `OfferLetterToggle` в шапке карточки письма (PDF) и в `OfferWordLetterCard` (Word); у выключенного письма
  карточка свёрнута, переключатель «Печать и подпись» закрыт.

## Реквизиты клиента (bx-rq)

- Бэк: `back/libs/rq-lib` (общий с `apps/rq`, форма `get_rq`/`store_rq` не менялась). Пресеты портала
  даёт `RqPresetService`: `bx_rqs` из БД (bitrix_id там строка, в коде всегда число), без зеркала —
  `crm.requisite.preset.list` по XML_ID, затем по имени; хардкода 1/3/5 нет (на april-garant это 2/4/6).
  `BxRqService.getRq` возвращает реквизиты компании плюс заготовку (-1) на каждый тип и ничего не пишет
  в Bitrix; маппер кладёт заготовку в `default` каждой группы, при пустой группе — ещё и в `items`
  (Альфацентр узнаёт «пусто» по `items[0].bx_id === -1`). `store_rq` с `bx_id: -1` требует `preset_id`
  портала и собирает реквизит из заготовки этого пресета; пользовательские поля (должность, основание,
  падежи) пишутся через каталог `crm.requisite.userfield.list`.
- Фронт `entities/bx-rq`: `startNewRecord({clientType})` — черновик из `rqs[type].default`;
  `saveBaseCreating` добавляет новый к списку (заготовка вытесняется) и делает его текущим; адаптер при
  старом бэке без `default` собирает шаблон из любого реквизита типа с очищенными значениями.
  Хук карточки `lib/hooks/use-base-card.ts`; экран — `widgets/requisites` (`use-requisites`).
- Тип клиента: `entities/deal` `resolveClientType` / `selectClientType(state)` — компания → сделка;
  в шапке чип `clientType` (`entities/client-card`, пишет `op_client_type` компании). Все сборщики
  документов берут тип из `selectClientType`.
- Текущий ИНН клиента: `entities/client-inn`, селектор `selectCurrentInn` (правило в
  `lib/resolve-current-inn.util.ts`). ИНН текущего сохранённого реквизита ведёт; `op_inn` компании
  запасной, пока он не принадлежит другому сохранённому реквизиту (`collectOtherRqInns`, `isForeignInn`):
  после смены типа клиента на тип без реквизитов ИНН прежнего реквизита текущим не считается. За
  селектором идут шапка (`selectClientCard`, чип ведёт на `/requisites`) и поле «Кому» экрана КП
  (`app/model/listeners/recipient-inn.listener.ts`, правило `nextRecipientInn`; первый вход —
  `initialRecipientInn`). ИНН в «Кому» можно заменить: правка с экрана ставит
  `offerDocument.recipientInnManual`, слушатель её держит, пока ИНН реквизита тот же, и пишет поле через
  `syncRecipientInn` (флаг снимается); строка под полем — `features/offer-form/lib/recipient-inn-note.util.ts`. Запись `op_inn` и пула в сделку и компанию по-прежнему делает
  `syncCurrentInn` только от реквизита с ИНН.
- Счёт требует верный ИНН в текущем реквизите: `invoiceInnBlocker` (`entities/offer-document/lib/invoice-inn.util.ts`)
  стоит в `offerGenerateBlocker` для Word и PDF; превью и КП без счёта он не закрывает. Проблем две
  (`invoiceInnProblem`): ИНН нет или он не сходится по контрольной сумме (`normalizeInn`; бэк печатает
  в счёт ИНН из «Кому»). Рядом с блокером рисуется `RequisitesLink` (`shared/ui`),
  `selectInvoiceInnMissing` подсвечивает пустой ИНН в шапке.
- Проверка ИНН общая: `shared/lib/inn-validate.util.ts` (`isValidInn`, `normalizeInn`, `digitsOf`; алгоритм
  как в back `normalize.util.ts`). Форма реквизитов проверяет ИНН по мере ввода:
  `entities/bx-rq/lib/rq-inn-check.util.ts` — `checkRqInn` (строка под полем, `ui/RqInnHint.tsx`; длина по
  типу реквизита черновика, проп `recordType` окна), `rqInnError` (сохранение с ошибкой закрыто в
  `BxRqEditModal.validateBeforeSave`), `rqFieldNotes` (красная строка под сохранённым ИНН на карточке,
  `useBaseCard().notes`).
- Неактивные кнопки формирования: `shared/ui/BlockedHint` (подсказка при наведении на обёртку кнопки,
  с `RequisitesLink`, когда `isRequisitesBlocker`) и `shared/ui/BlockerNote` (плашка `bg-warning/10`
  под кнопкой). Стоят у КП Word и PDF, «3 КП», договора (общая кнопка и кнопки вариантов) и отчёта о
  поставке.
- Тип клиента известен до работы с документами: фича `features/client-type-prompt`. Когда загружены
  компания, портал и реквизиты, слушатель `app/model/listeners/client-type-detect.listener.ts` один раз
  за загрузку сделки смотрит на тип клиента. Поле пустое и все реквизиты компании одного однозначного типа
  (`detectClientTypeByBundle`, `entities/bx-rq`) — тип пишется в `op_client_type` компании тем же thunk'ом
  `updateClientChoice`, что и чип шапки (код пункта — `getClientTypeItemCode`). Реквизитов нет или типы
  разные — запись не идёт; реквизиты только организации тоже не пишутся: в этом пресете лежат и коммерческие,
  и бюджетники, их различает только менеджер. Затем, пока тип неизвестен, окно «Укажите тип клиента» (`ClientTypePromptDialog`
  в `widgets/app-shell`) открывается поверх любого экрана. «Позже» скрывает его до перезагрузки страницы
  (флаг в сторе, без localStorage); поля нет на портале — окна нет.
- Текущий реквизит сделки — `snapshot.rqId` (v2; v1 и старые v2 без поля — первый подходящего типа).

## Спецификация договора и платные Legal Tech

- Бэк строит по паре строк на каждый платный пакет: первый — легаси-коды `specification_lt_packet` /
  `specification_lt_services` (их читают старые шаблоны), второй и дальше — `specification_lt_packet_N` /
  `specification_lt_services_N`. Код строки в DTO — строка с проверкой `SPECIFICATION_CODE_PATTERN`.
  Помощники — `back/apps/konstructor/src/document-generate/lib/specification-lt.util.ts` (`readLtPaidPackets`),
  ими пользуются договор (`legal_techs`), отчёт о поставке (`lt_packet`) и комментарий заявки RPA.
- Запрос формы: `lt.paidPackets` (имя товара и сервисы на пакет, ContractSpecificationLtPacketDto).
  `paidPacket`/`paidServices` остаются для легаси-клиентов (`init-form`).
- Фронт: `visibleSpecification` (сразу видно) и `specificationDetails` (активные скрытые) из `entities/contract-document`;
  разделы и пакеты LT — `features/contract-form/lib/specification-sections.util.ts`, UI —
  `SpecificationDetails` (Collapsible) и `SpecificationLtPackets`.
- Адрес клиента в договоре — только юридический (type_id 6), у физлица тоже. Подпись на экране —
  «Юридический адрес» для всех типов клиента (`addressTitle` в `entities/bx-rq/lib/address-util.ts`);
  «Адрес прописки» (тип 4) не используется и не проверяется — решение владельца 12.11.2026.

## Договоры по вариантам комплекта (23.11.2026)

- Договорная единица — вариант комплекта в договоре: при `multi_contract` это отдельный договор, при `single_contract`
  спецификация общего. Когда варианты продаются вместе (на экране «Все варианты…») и участников документа два и больше, `selectContractUnits(state)`
  отдаёт по единице на участника (`key` — строка от `variantSmartId`, набор строк `general`, шапка `summary`). Открытый
  вариант берётся из живого состояния, остальные из слепков; участников даёт вход по режиму `selectModeVariantsInput`
  (`buildVariantEntries`); участник, которого собрать нельзя, попадает в `skipped` и даёт блокер тем же текстом
  (`contractGenerateBlocker`). Режим
  `compare` («Только открытый вариант»), один участник и отсутствие вариантов единиц не дают: экран работает по живому
  состоянию. Режим выбирают на этом же экране (`ComplectModeSelect` в итоге справа над кнопкой формирования).
- Запросы собирает ядро без стора (`lib/build-contract-core.ts`: каталог, набор строк, значения единицы, общие данные);
  `buildSpecificationFormRequest` и `buildContractGenerateRequest` — обёртки над ним для живого состояния.
- Состояние единиц — `contractDocument.units[key]` (форма, спецификация, номер, результат), `unitsRetained` на входе на
  экран удаляет вышедшие из участников. Вход: `initContractDocument` грузит живую форму, затем формы единиц по одной;
  `generateContractUnit(key)` и `generateContractUnits()` (по очереди, сбой одной не останавливает остальные) сохраняют
  слепок и пишут результат в состояние единицы. Поля сделки, реквизит и поставщик общие. Вход ждёт настройки сделки, а
  стадии вариантов из Битрикса — только когда варианты продаются вместе (`selectContractVariantsSettled`): обычный
  договор от скорости Битрикса не зависит.
- Редакция сборки (30.12.2026): `formStale` делает устаревшими все формы, живую и единиц, и увеличивает
  `contractDocument.formRevision`. Ответ на запрос прежней редакции отбрасывается, экран по новой редакции запускает
  `initContractDocument` ещё раз. На отчёте о поставке перечитывать некому, поэтому `fetchContractForm` после устаревшего
  ответа повторяет запрос сам. Прежние строки остаются в состоянии до новой загрузки (их читает отчёт) и стираются, когда
  она началась: сбой не оставит в договоре строк прошлой сборки. Ответа ждём 30 секунд, дальше ошибка и «Повторить».
- Договор печатает строки спецификации, поэтому ждёт её. Причины неактивной кнопки у каждой раскладки свои, все в
  `lib/select-contract-blocker.ts`: `singleContractBlocker`, `separateContractsBlocker`, `commonContractBlocker`, у карточки
  единицы `unitContractBlocker`. Договору по открытой сборке сбой формы не мешает, договорам вариантов мешает: в карточке
  причина и «Повторить» (`SpecificationLoadError`). `generateContract`, `generateCommonContract` и `generateContractUnit`
  проверяют то же самое перед запросом: между нажатием и отправкой сохраняется сделка, и сборка за это время могла смениться.
- Список вариантов не загрузился, а в сделке выбраны «Все варианты»: договор не собирается (`VARIANTS_FAILED_BLOCKER`).
  Не пришёл и сам режим: договор идёт по открытой сборке с предупреждением у кнопки (`selectVariantsUnknownNote`).
- Раскладка экрана (30.12.2026) — `selectContractLayout`: `single` (единиц нет), `common` (один договор на все варианты),
  `separate` (свой договор у каждого). `common` нужен режим `single_contract` и шаблон с циклом `{#specifications}`: бэк
  ответил, что цикла нет, — раскладка `separate` и пояснение `selectSeparateContractsNote`. Ответа ещё нет или спросить
  не удалось — раскладка `common`, отказать может сам бэк.
- Разметку шаблона сообщает `contract/template-capabilities`: thunk `checkContractTemplates` на каждом входе на экран
  (шаблон в админке могли заменить) спрашивает шаблоны из `contractTemplateScopesOf` и пишет ответ в
  `contractDocument.templates` по ключу `contractTemplateKey` (портал, поставщик, вид договора, тип клиента, вид поставки).
  Договору с одним Гарантом разметка безразлична, запроса по нему нет. В режиме одного договора спрашиваются шаблон первого
  варианта и шаблоны вариантов с несколькими Гарантами: договоры могут оказаться раздельными. Прежний ответ остаётся до
  нового и при сбое; ответа ждём 10 секунд, дальше кнопка доступна, причина написана рядом.
- Общий договор: `generateCommonContract` → `buildCommonContractRequest`. Верхний уровень запроса — первый вариант с
  номером, датами, реквизитом и поставщиком экрана, в `variants` по записи на единицу (`buildContractVariantCore`:
  строки, наборы, итог, наполнение, регионы, своя `contractSpecificationState`). Результат лежит там же, где у живого
  договора (`contractDocument.generate`), номер — в `contractDocument.contractNumber`. `commonContractBlocker` требует от
  вариантов одинаковых вида договора, числа месяцев и вида поставки (`commonContractProblem`, те же правила на бэке дают
  400). Месяцы берутся из плана срока, того же, что в окне и в запросе: число лицензий на них не влияет, у бюджетной
  организации с датами договора они общие при любом количестве.
- Несколько Гарантов в наборе: запрос договора и участник-вариант несут `complects` (`buildGarantSections`: разделы КП плюс
  `rowIndex`, место строки Гаранта в `rows`). Шаблон с циклом `{#garants}` печатает по блоку на Гарант из этих разделов,
  правки общих строк спецификации туда не попадают: редактор предупреждает (`isPrintedByGarant`).
- Ошибки бэка в договоре показываются его текстом (`requestErrorText`).
- Экран: `features/contract-form` (`ContractUnitsSection`, карточка единицы, `SpecificationEditor` общий с живым договором),
  выбор между списком и одиночным блоком — `widgets/contract-document-screen`. В раскладке `common` у карточки нет номера и
  «Сформировать»: они одни и стоят в итоге справа.
- Итог справа (28.11.2026): состав низа итога задаёт `contractSummaryParts(layout)` (`features/contract-form/lib/contract-summary.util.ts`):
  выбор режима (`ComplectModeSelect`), поставщик, номер договора (`ContractNumberField`, только при одном договоре) и кнопка
  формирования. Кнопка есть всегда: в раскладке `separate` это `ContractGenerateAllButton` («Сформировать все договоры»), иначе
  `ContractGenerateButton` (`scope`: `single` или `common`). Активность и причину считает `contractGenerateButtonState`
  (блокер раскладки и идущее формирование), в UI кнопка не прячется. До 28.11 при единицах итог кнопки не имел: «Сформировать все» стояла над карточками
  договоров, поэтому в режимах «Все варианты» кнопка в итоге «как-то не всегда» появлялась. На экране отчёта о поставке
  (`widgets/supply-report-screen`) тот же `ComplectModeSelect` стоит в итоге над поставщиком и кнопкой «Сформировать отчёт».
- Итог на шаге «Документ» (хаб выбора типа) без кнопок: `FlowSummary` с `showBack={false}` `showNext={false}`; какие кнопки
  перехода есть у итога, решает `flowSummaryButtons` (`features/flow-summary/lib`), соседей шага — `findFlowNeighbours`.
- «Назад» на экранах вне шагов (реквизиты) — `ScreenBackButton` из `shared/ui/Screen`, возврат по истории (`nav.back`).
- Контакты отчёта (28.11.2026): единственный источник — слайс `crmContact` (`entities/crm-contact`, пакет `@workspace/crm-contacts`),
  `supplyReport` их не хранит. Карточка `SupplyContactsCard` и строка «Контакты» чек-листа читают одно и то же:
  `selectCrmContactsFill` (заполненность) и `selectCrmContactsLoadState` (идёт загрузка, отказ, готово; чистая
  `crmContactsLoadState`), слова для числа и пробелов — `contactsCountText` и `contactsGapParts`.
- Отчёт о поставке (28.11.2026): `needProcess` («Запустить процесс поставки») по умолчанию `false`, значение живёт только в
  `supplyReport` и не сохраняется; блоки итога отчёта — список в `SupplyReportAside`.
- Форма «Поставка»: бэк отдаёт зависимые поля групп договора и счёта (`contract_number`, `contract_result`, `current_contract`,
  `invoice_*`, `current_invoice`) с `isActive=false`, как отдавал Laravel; легаси включало их ответом «Да»
  (`reducDependComponentInputs`). `visibleSupplyItems` теперь показывает зависимые поля, пока триггер (`is_contract_done`,
  `is_invoice_done`) отвечает «Да», собственный `isActive` не смотрит; `groupSupplyItems` собирает блок «вопрос + поля под ним»
  (`SupplyFieldGroup`). Обязательность зависимых полей берётся с бэка (по умолчанию нет; легаси делало их обязательными).
  Дата и номер на бэке одно строковое поле «Дата и номер»; отдельного поля даты нет. Файл уходит base64 в `files[]` init-supply,
  результат — select-вариантами бэка. Номер по умолчанию: `setSupplyValue` при «Да» подставляет в пустое поле номер из поля
  сделки (`contract_number` / `invoice_number` по pbx-коду, портал заводит их сам) или номер экрана «Договор» (`supplyNumberDefaultPatch`).
- Сохранение формы «Поставка» (23.12.2026, сделка 38342): поле живёт там, где у портала есть место
  (`lib/supply-field-store.util.ts`, `supplyFieldStore` по полю и по выбранному варианту). Поле сделки с тем же pbx-кодом и
  подходящим типом (april-garant и gsr заводят `sale_date`, `client_call_date`, `is_contract_done`, `contract_number`,
  `contract_result`, `is_invoice_done`, `invoice_result`, `situation_comments`) — `saveSupplyField` пишет его через
  `updateDealField` по blur, вариант списка — сразу (`pickSupplyOption`); запроса нет, если в сделке то же значение
  (`supplyDealWrite`). Пока поле пишется, новый выбор ждёт в `resaveQueued` и уходит после записи (в сделке остаётся
  последний), крутилка — по полю (`saving`). Вариант ↔ id варианта портала по коду, `invoice_result` `in_progress` ↔ `in_work`
  (как init-supply бэка); вариант формы без пары на портале живёт в черновике. При открытии `fetchSupplyForm` кладёт поверх
  формы бэка сохранённое (`withStoredSupplyValues`): вариант сделки, которого нет в форме (`contract_result = scan`), стоит как
  есть, вариант, неизвестный порталу, — пустым (чужое умолчание в отчёт не уходит); потом умолчания экрана заполняют только
  пустое (`withSupplyNumberDefaults`). `invoice_number` в сделку не пишется (`SUPPLY_DEAL_RESERVED_CODES`: поле занимает номер
  счёта КП и нумерация). Черновик `supplyReport.draft` — правленные менеджером (`touched`) поля без места в сделке, скрытые
  группой тоже (`buildSupplyDraft`); умолчания и подставленный номер в него не идут, при новом счёте номер берётся из сделки
  заново. Сменился номер счёта текущего поставщика (сменили поставщика, выдан счёт) — `supply-report.listener` меняет
  подставленный номер в открытой форме (`supplyInvoiceNumberPatch`), введённый менеджером остаётся. Черновик пишет только `saveSnapshot` (`buildCurrentSnapshotV2(state, { withDocuments: true })` → `documents.supplyReport`),
  записи вариантов и избранного его не несут. Восстановление: `restoreSnapshotRecord(record, { withDocuments: true })` (вход
  сделки и `setServicePeriod`) шлёт `snapshotActions.documentsRestored` → слушатель `supply-report.listener` → `restoreSupplyDraft`
  заменяет черновик целиком; у периода сервисного отдела без слепка черновик пустой — чужой период не наследуется, открытая
  форма возвращает поля черновика к сделке и умолчаниям бэка (`defaults`). Сделка создана из компании (`appActions.setDeal`) —
  `flushSupplyFields` дописывает в неё правленные поля сделки и приложенные файлы; так же введённое уходит в созданный элемент
  следующего периода. `reset` новой сделки всё чистит, ⟳ той же сделки оставляет черновик (`keepDraft`): слепок по нему не читается.
  Новых запросов на старте нет: сделка и слепок уже загружены.
- Черновик «Поставки» уходит в слепок сразу (31.12.2026): `persistSupplyDraft` после записи поля сравнивает `draft` с
  `savedDraft` (что уже лежит на сервере) и зовёт `saveSnapshot({ variantsWrittenByCaller: true })`. Раньше он ждал сохранения
  сделки, и закрытый конструктор терял «Дату и номер» счёта. У следующего периода без элемента смарта записи нет: слепок самой
  сделки его черновиком не перезаписывается.
- Файлы «Поставки» (`current_contract`, `current_invoice`; `model/SupplyFileThunk.ts`, `lib/supply-file-value.util.ts`): место
  файла — файловое поле с тем же кодом у сделки, а в следующем периоде отдела сервиса у его элемента смарта (`supplyFieldStore` →
  `deal`), поля нет — `none`, файл только в форме. `pickSupplyFile` кладёт base64 в `files` и сразу пишет его в период
  (`period-entity.service`: сделке `{ fileData: [имя, base64] }`, убрать — `{ id, remove: 'Y' }`; элементу смарта `[имя, base64]`,
  убрать — пустая строка), затем перечитывает поле: на неверный файл Битрикс ошибкой не отвечает и оставляет прежний, поэтому
  сравнивается id. Ссылки у `crm.deal.get` — `showUrl` / `downloadUrl`, у `crm.item.get` — `url` / `urlMachine`. Имени файла
  Битрикс не отдаёт, его помнит черновик рядом с id (`{ fileId, name }`); файл в поле уже другой — подпись «Файл приложен». На бэк
  приложенное в этой сессии уходит содержимым (`files[]`, уже записанное в поле помечено `isStored`: второй раз его писать
  незачем), лежащее в поле — ссылкой в `value`: её временный ключ живёт около часа, поэтому перед init-supply и передачей в
  сервис период перечитывается (`refreshSupplyFileLinks`). Отчёт ждёт файлы, которые ещё пишутся, до 15 с (`settleSupplyFiles`).
  Менеджеру ссылка даётся без ключа (`supplyFileHref`).
- Открытую заявку RPA экран ищет при входе (`findSupplyRpa`), итог лежит в `rpaId` и `rpaSearch` (`pending`, `done`,
  `failed`), подпись под галкой собирает `supplyProcessNote`, предупреждение окна передачи — `openRpaWarning`. Отправка этот поиск не
  ждёт: перед записью init-supply на бэке сам читает заявки сделки, поэтому отказ Битрикса в окне второй заявки не заводит, а
  заявка, закрытая при открытом окне, не переписывается. Не смог проверить и сервер — причина в `openRequestWarning`.
- Заявка записана, а документы на Диск, контакты в сделку или состав в ленту дошли не все, открытая заявка не проверена либо уже закрыта
  (`diskWarning`, `contactsWarning`, `timelineWarning`, `openRequestWarning` ответа init-supply):
  тексты лежат в `generate.warnings`, экран остаётся открытым (`stay` функцией у `runDocumentToDeal`) и показывает их
  (`SupplyProcessWarnings`) с кнопкой «Открыть сделку».
- Чек-лист готовности в итоге отчёта: чистые функции в `entities/supply-report-document/lib/supply-readiness.util.ts`
  (`dealFieldsProgress` и `requisitesProgress` из `contract-document`, `companyFieldsProgress`, `supplyFormProgress`,
  `buildSupplyReadiness`; контакты приходят готовыми из слайса `crmContact`), селектор `selectSupplyReadiness` собирает вход из стора, подписка — с `supplyReadinessEqual`.
  Заполненность реквизита — `pushRqProgress` (`bx-rq`), общий с `validatePushRq` отбор полей `pushRqGroups`. Клик по строке
  прокручивает к якорю (`SUPPLY_REPORT_ANCHOR` у обёрток карточек в `SupplyReportScreen`, `scrollToAnchor` из `shared`);
  при замене карточки контактов якорь остаётся на обёртке. Пометки способа сохранения у блоков — `dealFieldsSaveNote`
  (`contract-form`) и `supplyFormSaveNote` (`supply-report-form`, по месту хранения видимых полей: `splitSupplyStores`).
- Состав экрана отчёта по порталу (31.12.2026): `appSettings.config.supplyReport`, ключи реестра `supply_report_*`. Скрытие и
  звёздочки считают чистые функции `lib/supply-report-fields.util.ts`; готовое отдают селекторы `selectSupplyReportDealFields`,
  `selectSupplyCompanyFields` (`model/report-fields.selectors.ts`) и `shownSupplyItemsOf` (`lib/supply-report-content.ts`).
  Скрытое поле уходит с экрана и из обязательных, в запросы отчёта и заявки его значение идёт как раньше. Звёздочку полей формы
  ставит бэк, когда отдаёт форму, у полей сделки и компании — фронт; `requiredFields: null` значит, что бэк настройки ещё не знает.
  Строгость `block` закрывает отчёт последней проверкой `supplyReportBlocker` (`lib/supply-report-checks.ts`): реквизиты и контакты
  остаются предупреждением. Поля компании (`SupplyCompanyCard`) пишет `updateCompanyChoice` (`client-card`), тем же путём, что чипы
  шапки: тип клиента выравнивает ИНН, готовые договор и отчёт после него устаревают, остальные поля делают устаревшим отчёт
  (`setupSupplyReportListeners`, `printedCompanyValuesOf`). Итог записи — `saved` / `denied` / `failed`: нехватку прав на компанию
  карточка называет отдельно, повторный выбор её не исправит. Отчёт ждёт запись, которая ещё идёт (`settleCompanyChoices`), как и
  файлы. Значение компании, которого нет в слепке портала, считается заполненным (`isUnknownValue`). Экран перечитывает
  спецификацию по `formRevision`, как экран договора: тип клиента меняют прямо на нём.
- Текущий период отдела сервиса (31.12.2026): `selectIsCurrentPeriod` / `selectIsRunningComplect`
  (`entities/service-offer/model/period.selectors.ts`). Плитка отчёта о поставке закрыта (`hubDocuments`), сам отчёт держит
  `supplyReportBlocker`. Остальные входы в документы и «Сохранить сделку» идут через `useCurrentPeriodGuard` +
  `CurrentPeriodDialog` (`features/service-period`), открытие варианта над действующим комплектом тоже. `saveDealIfChanged`
  действующий комплект пишет только с `isConfirmed` (документ, который менеджер подтвердил): в легаси в этом периоде кнопки
  «Документ» не было вовсе. Поля и файлы блока «Поставка» в текущем периоде не пишутся.
- Два периода отдела сервиса (31.12.2026). У полей договора и дат, номера и срока счёта, поставщика, блока «Поставка» с файлами по
  два значения: текущий период и обычная сделка читают и пишут поля сделки, следующий — поля своего элемента смарта с теми же
  pbx-кодами. Общий путь один: `selectPeriodFields` / `selectPeriodValues` / `selectPeriodFieldValue` и `writePeriodField`
  (`entities/service-offer/model`); брать для этих полей `app.bitrix.deal` и `updateDealField` напрямую нельзя. Значения смарта
  лежат в `serviceOffer.values` по ключам `UF_CRM_…`, как у сделки, запись идёт по `bitrixCamelId`. Поле, которого у смарта на
  портале нет, живёт в слепке периода (`contractDocument.keptFields` → `documents.contractFields`): значение сделки вместо него не
  подставляется. Поле установили позже — первая запись переносит значение в него.
  - Переключение (`setServicePeriod`): пока идёт действие, которое запишется в открытый период, — отказ с причиной
    (`periodSwitchBlocker`: сохранение сделки ждёт ответа, счёт выставляется — `app.issuingInvoices`, договор варианта
    формируется, варианты загружаются или записываются); навстречу ему варианты не открываются, пока переключается период
    (`ComplectVariantThunk`). Дальше ждём записи полей (`settlePeriodWrites`, до 10 с), читаем всё, что нужно новому периоду
    (`loadNextPeriod`: слепок, поля смарта из портала, элемент; `withAttempts` — до трёх попыток, вместе не дольше 20 с), и
    только потом `periodOpened`. По нему `contractDocument`, `offerDocument`, `supplyReport`, `documentProvider`, `snapshot`, `dealSend`
    забывают значения прежнего периода. Не прочиталось — `refused`, открытый период остаётся с введённым. Пока идёт переключение
    (`selectIsPeriodSwitching`), сохранение, плитки документов и сами документы закрыты.
  - Бэк на запрос слепка сделки, которого нет, отдаёт запись другого периода: `loadRecord` её отбрасывает, а на входе
    `restoreSnapshot` берёт из неё только сборку. Сборка периода без своей записи ждёт возврата в `parked`.
  - Элемента смарта ещё нет: поля ждут его в `pending`, `saveSnapshot` отказывается (сборка легла бы в запись самой сделки).
    Элемент создают «Сохранить сделку» и документ (`ensureNextPeriodSaved` в `runDocumentToDeal` и `issueInvoice`), после
    `setSmartId` введённое дописывают `flushPendingPeriodFields` и `flushSupplyFields`; документ ждёт, пока оно запишется.
  - Элемент смарта сотруднику закрыт правами Битрикса (`isBitrixAccessDenied`): период открывается по своему слепку, введённое
    хранится в нём же, под переключателем висит причина (`ITEM_DENIED`).
  - Начатое в одном периоде в нём и заканчивается: `writePeriodField`, `issueInvoice`, `adoptIssuedInvoiceNumber` помнят период на
    своём старте, экран другого периода итога не видит. Сохранение периода, из которого ушли, сорвалось — `leftPeriodFailed`:
    объявление с названием периода и без «Пересохранить» (оно записало бы уже другую сборку).
  - Варианты в двух периодах (31.12.2026). Запись варианта на сервере, его элемент смарта, товары и стадия — это действующий
    комплект. У следующего периода своё: настройки сборки с открытым вариантом, наборы (`builds`) и стадии (`stages`). В сторе это
    `complectVariant.nextPeriod` (в нём же `current`: выбор текущего периода, ждёт возврата), на сервере `documents.periodVariants`
    слепка периода (`periodVariantsOf`). Пишут его любое сохранение периода и `savePeriodVariants` после смены режима, «Отклонить» и
    «Вернуть»; элемента периода ещё нет — всё ждёт первого сохранения. Сборка пуста (начат новый вариант) — слепка нет, и решение
    по вариантам не принимается: на экране причина.
    - В слепок уходят наборы и стадии всех вариантов, и тех, что в периоде не открывали: с `isComplete` список у периода свой, и
      правки, отказы и новые варианты текущего периода в него не попадают (`recordsOfPeriod`). Запись старого формата или с
      неполной строкой набора не даёт: `isComplete` тогда нет, и в новую сделку такой вариант едет с тем, что лежит в его записи.
      Стадия из слепка решает, закрыт ли вариант; пока он в работе в обоих периодах, видна стадия элемента
      (`selectVariantStageOf`). Отложенный период, которого на сервере ещё нет (`parked`), помнит только тронутое
      (`ownPeriodVariantsOf`). «Новый вариант» до первого сохранения закрыт: пустую сборку отложить нельзя. Записанное тут же
      попадает и в стор (`periodVariantsSaved`): следующая запись берёт остальные варианты оттуда, даже если список с тех пор
      изменился или не перечитался. Стадии «Успех» и «Не состоялся» в слепок не идут: их ставит бэк (заявка и перезаключение), в
      конструкторе их не снять. Не идёт и стадия варианта, чьего элемента в списке нет: она неизвестна, а «в работе» из слепка
      снимает прежний отказ, когда уходит заявка поставки.
    - Открытым следующий период, пока своего выбора у него нет, считает вариант, открытый в текущем. Ни один не открыт — и в нём
      тоже, даже если вариант у сделки единственный: сборка с экрана заменила бы набор, к которому не относится. Сборка без
      варианта лежит только в слепке периода, поэтому перед открытием варианта на её место конструктор спрашивает
      (`selectOpenVariantConfirm`). Такой же набор есть у одного из вариантов (его только что закрыли) — вопроса нет.
    - Следующий период открыли в двух окнах — наборы и стадии остаются за тем, кто сохранил последним.
    - Показывать и сравнивать варианты только через `selectVariantRecords`: записи глазами открытого периода. `complectVariant.records` —
      записи сервера, они нужны самим действиям над вариантами.
    - Вариант, заведённый в следующем периоде, узнаётся по `serviceSmartId` в записи (`isNextPeriodVariant`). Текущий период его не
      показывает, в следующем он живёт как в обычной сделке: запись, товары, стадия элемента, удаление. Вариант действующего
      комплекта следующий период не удаляет (`selectVariantDeleteBlocker`).
    - До 31.12.2026 сохранение следующего периода писало его сборку в запись самого варианта. В такой записи тоже стоит
      `serviceSmartId`, поэтому текущий период её не открывает, а второй вариант сам не заводится. Слепок того времени вариантов не
      помнит: открытым следующий период считает вариант с той же сборкой в записи (`savedPeriodVariantId`), нет такого —
      открытый в текущем.
    - Перезаключение (бэк, `supply/init-deal`) кладёт набор периода в копию варианта; отклонённые в периоде и заведённые в текущем
      позже не едут. Заявка (`supply/init-supply`) снимает с участников прежний отказ: «Вернуть» следующего периода элемент смарта
      не меняло.
    - КП следующего периода по варианту действующего комплекта двигает стадию элемента вперёд, до «КП», как в обычной сделке. На
      участие в документах это не влияет.
  - Счёт следующего периода идёт без варианта комплекта (`selectInvoiceOpenVariantId` → `null`): варианты в журнале счетов
    принадлежат действующему комплекту.
  - Уход с формы счёта возвращает правки, только пока открыт тот же вариант (`needsRevertOnLeave`): за время ответа сервера
    могли открыть другой.
  - ⟳ оставляет следующий период открытым и перечитывает поля элемента (`rereadNextPeriod`); из текущего периода начатый
    следующий тоже цел (`serviceOfferActions.reloaded`).
- Формат отчёта о поставке «Word / PDF» (28.11.2026): `supplyReport.format` (`docx` по умолчанию, `pdf`), поле `format` запроса
  `generate-document` описано руками в `model/dto.ts` (в сгенерированных типах его пока нет; `docx` — Word и PDF через LibreOffice,
  `pdf` — сразу PDF без Word). Переключатель `SupplyReportFormatSelect` стоит в итоге рядом с «Вариантами». Выбор помнится в
  `localStorage` (`lib/supply-report-format-storage.util.ts`, ключ `konstructor:supply-report-format`, чтение при открытии экрана
  `restoreSupplyReportFormat`, запись `chooseSupplyReportFormat`), в слепок сделки не попадает и переживает `reset` новой сделки.
  Смена формата сбрасывает готовый отчёт (`setFormat`): ссылка собрана в прежнем формате.
- Колонка итога (`ScreenSplit`, 28.11.2026): от `lg:` не выше окна (`max-h-[calc(100vh_-_var(--spacing)*20)]`, прокрутка внутри),
  низ карточки (`[data-slot=card-footer]`) липнет к низу колонки: кнопка отправки или перехода всегда видна.
- «Далее» на шаге «Цены» со сделкой ведёт на «Документ» сразу, сохранение идёт в фоне (29.11.2026): `dealSummaryActions` отдаёт
  `nextSavesDeal`, `useDealSummaryActions` — `onNext`, который запускает `saveDealInBackground` и возвращает `true` (`FlowSummary`
  переходит без ожидания). `sendDeal` один на все кнопки: повторное нажатие во время отправки второй запрос не запускает, а
  `saveDealInBackground` в этот момент ставит `dealSend.resaveQueued` — сразу после идущей отправки уходит одна повторная по
  свежему состоянию (любое число нажатий схлопывается в одну). Сбой лежит в `dealSend.failure` (его сбрасывают успешная отправка и
  закрытие объявления; новая отправка не трогает) и висит объявлением «Сделка не сохранена: причина» с «Пересохранить» на шаге
  «Документ»: `DealSaveFailureNotice` стоит в слоте `notice` липкой плашки шагов (`FlowLayout` → `FlowNav`), подключает его
  `FrameFlowLayout` (публичная версия сделки не знает). Ошибка и «не записано» — `DealSendStatus` в итоге «Цен».
  «Сохранить сделку» стоит в итоге рядом с «В избранное» (без `navigateAfter`, сохраняет без ухода). С 24.12 «Далее», степпер, открытие варианта, заготовка «Избранного» и «домой» с шагов сборки («Новый вариант» — только с «Цен», `isSavedOnLeave`) идут через `saveDealIfChanged`: он сверяет слепок с `dealSend.saved` (`model/saved-build.ts`). `saved` ставит только подтверждённая запись этой сессии, поэтому первый переход сохраняет всегда. Галочка на кнопке (`useDealSend().isDone`) берётся там же, `selectIsDealUpToDate`: отправка в статусе `done` и `isDealSaveNeeded` даёт false; сравнение слепков запоминается (`lruMemoize`) и идёт заново, только когда по ссылке сменился срез из списка `SAVE_RULE_SLICES` (правило начало читать новый срез: добавить его в список). Слепок из базы содержимым сделки не считается: его пишут и без полей сделки (открытие варианта, выпуск документов).
- Окно подтверждения договора (29.11.2026, `features/contract-confirm`): «Сформировать договор», «Сформировать все договоры» и
  «Сформировать» у договора варианта открывают окно, запрос уходит только по «ОК, делаем». Срок и суммы считает
  `entities/contract-document/lib/contract-term-plan.util.ts` (`buildContractTermPlan`), тексты окна —
  `features/contract-confirm/lib/contract-confirm-view.util.ts`, хук `useContractConfirm` держит открытие и подтверждение, окно
  `ContractConfirmDialog` только рисует. Планы всех договоров экрана — `selectContractTermPlans` (кэшируется), тот же расчёт
  кладёт `contractMonths` в запрос `contract/generate` (поле описано руками в `model/dto.ts`, `ContractMonthsFields`).
  Три варианта: бюджетная организация + договор услуг (срок по датам `contract_start`/`contract_end`, иначе по полю формы
  `contractQuantity`, иначе по количеству товара), лицензия и абонемент (срок самого товара, даты на него не влияют;
  `productTermOf`, правило то же, что на бэке: три лицензии на год дают год, два абонемента на полгода тоже год), остальные
  клиенты (аванс по количеству товара). Счёт месяцев по датам: `lib/contract-months.util.ts`,
  дата «по» входит в договор, неполный месяц округляется вверх. Поле формы `contractQuantity` новая форма бэка пока не отдаёт:
  как только появится, окно покажет и будет править его (`contractDocumentActions.contractMonthsSet`).
- Суммы над спецификацией (28.12.2026): «Сумма в месяц», «Сумма предоплаты» и «Сумма по договору» экран считает по тому же
  плану срока (`contractSumsOf`, `entities/contract-document/lib/contract-sums.util.ts`), поэтому они совпадают с окном
  подтверждения и учитывают даты договора и ручную цену итога. Услуги: цена месяца × срок по датам `contract_start` /
  `contract_end`, без дат 12 месяцев (`DEFAULT_SERVICE_MONTHS`); срок написан в подписи («за 10 мес.»). Лицензия и абонемент:
  срок уже внутри цены, показывается цена всего количества. Плана нет (договора нет в сборке): показываются поля формы бэка.
- Поля сделки отчёта раскладываются строками: `SUPPLY_REPORT_DEAL_FIELD_LAYOUT` (`entities/contract-document/model/types.ts`) и
  `buildDealFieldRows` (`lib/deal-field-rows.util.ts`). Нет поля в сделке — строка сжимается, поле не переходит в чужую пару;
  поле вне раскладки идёт отдельной строкой в конце. `ContractDealFieldsCard` принимает `layout`, без него поля текут по сетке.

## Экран КП: превью, поля, падежи (06.11.2026)

- Раскладка (01.12.2026, `widgets/offer-document-screen/ui/OfferDocumentScreenBody.tsx`): на месте заголовка
  `OfferDocumentFormatSwitch` («Как собрать КП», без пояснения) и «К документам»; счёт — `InvoiceAside` в
  «Сборке» (галочки; `useInvoiceAside` открывает `InvoiceDetailsDialog` со сроком, номером, ИНН и галочкой
  «Разрешить счёт без ИНН» — `offerDocument.invoiceWithoutInn`, через `selectInvoiceInnChecked` снимает блокер
  ИНН и подсветку шапки; строка `invoiceSummaryLine` с «изменить»). Вопрос о презентации задаёт окно перед
  формированием: `usePresentationGate(run)` (черновик ответа, в стор уходит на «Сформировать», затем `run`;
  презентаций нет — сразу `run`), `PresentationGateDialog`; Word — `OfferGenerateButton`, PDF —
  `OfferPdfGenerateAction` (`OfferPdfGenerateButton onGenerate`). Вкладки «Настройка», «Превью» и «3 КП для торгов»
  (`useOfferDocumentTabs`, вкладка есть при `zakupkiEnabled`). «Кому» (`RecipientFields`, без своей карточки)
  передаётся слотом в карточку письма: `OfferWordLetterCard recipient` (видно при включённом письме) и
  `OfferPdfTemplateCard letterRecipient` → `OfferPdfLetterCard recipient` (карточка письма открыта, пока
  письмо включено). Справа «Сборка» с `BuildSummary collapsible`; поставщик выбирается только в шапке (`ProviderChip`);
  окна счёта и презентации — `shared/ui/PlainDialog` (плотный фон, заметные галочки: `VISIBLE_CONTROL_CLASS`); сводка «Кому / От кого / Счёт» (`OfferPartiesSummary`) снята.
- `BuildSummary collapsible` (КП, договор, отчёт о поставке): факты свёрнуты в строку «комплект · доступ»
  (`summaryHeadline`), видны только факты с `isWarning` (`collapsedFacts`); выбор менеджера помнится в
  localStorage (`konstructor:summary-expanded`). На шагах сборки и хабе документов сводка без свёртки.

- Текстовые поля, от которых зависит превью PDF (получатель, фраза об акции, исходящий номер, письмо),
  отдают значение по blur: `BlurCommitInput` / `BlurCommitTextarea` из `@workspace/april-ui/fields`
  (хук `useCommitOnBlur`). Enter в однострочном поле снимает фокус. Селекты и переключатели — сразу.
- `PdfPreviewViewer` (shared): область постоянной высоты (85vh, не меньше 640px), страница во всю ширину
  колонки, прокрутка внутри. Раньше высота шла от содержимого и страница вписывалась целиком — мелко.
- Падежи адресата КП — дательный (легаси nameCase/wordCase): `rq/case` с `grammaticalCase: dative`, у должности
  склоняется главная часть («Заместителю генерального директора»), сокращение в начале не трогается.
  Реквизиты и договор просят родительный (по умолчанию, совместимо с apps/rq).
- Бесплатные блоки старых слепков: индексы 3 и 11 → `bcaonsalting` и `ltsemi` (коды каталога). Сохранённые
  уже с `bcaonsalting_free`/`ltsemi_free` чинит `normalizeComposition` (`LEGACY_FREEBLOCK_ALIASES`).
- База знаний консалтинга (29.11.2026): по прайсу «Правовой консалтинг. Премиум» и «Советы экспертов» дают ту же «Базу знаний
  службы правового консалтинга», что стоит в бесплатных блоках комплекта, поэтому отдельного блока «ПК Премиум: База знаний»
  нет. Правило консалтинга (`rules/consalting.ts`) ставит `bcaonsalting` один раз (`addUnique`), «2 заключения» и «устные
  консультации» по выбору. Снятие или смена консалтинга убирает `twoconsalting`/`orallyconsalting`, если их нет в умолчаниях комплекта (у `companyPro` устные консультации по умолчанию), а `bcaonsalting` только
  если прежний консалтинг был и базы знаний нет в бесплатных блоках по умолчанию комплекта (`complect.defaults.freeBlocks`).
  Прямая галочка закрыта у `twoconsalting`/`orallyconsalting` всегда и у `bcaonsalting`, пока консалтинг её даёт
  (`isConsaltingLockedFreeblock`). Старый код `pbcaonsalting` (индекс 8 таблицы v1 и слепки v2) читается как
  `bcaonsalting` через `LEGACY_FREEBLOCK_ALIASES`: `normalizeFreeBlockCodes` заменяет код и убирает повторы, его зовут
  `normalizeComposition` и разбор слепков v1.

## Вкладка карточки: шаги точками и фрейм на весь экран (26.12.2026)

«Маленький экран» — вкладка карточки CRM (`*_DETAIL_TAB`, `selectIsSmallDisplay`). Над приложением стоят заголовок карточки
Битрикса и строка её вкладок.

- **Шаги точками.** `StepNav` (`@workspace/april-ui/navigation`) получил проп `marker`: `number` (по умолчанию, кружок с номером)
  и `dot` (точка без цифр). Вид точки выбирает `stepMarkerKind` (`step-nav.util.ts`): текущий шаг — крупная точка в цвет тона,
  пройденный — закрашенная, будущий — пустая с обводкой, закрытый — мелкая приглушённая; рисует `StepNavMarker`. Точки включает
  только `FlowNav` во вкладке карточки (`compact`), полоса шагов там около 24 px (была 32). Админка и большое окно остаются с номерами.
  У точки нет цифры, а подписи не текущих шагов на узком экране скрыты, поэтому номер и название шага («Шаг 2: Комплект»,
  `stepButtonName`) уходят в `aria-label` и `title` кнопки. Тест `packages/april-ui/src/navigation/__tests__/step-nav.test.ts` идёт в прогоне конструктора (`vitest.config.ts`).
- **Фрейм сам встаёт на весь экран.** Общий код в `@workspace/bitrix`, `packages/bitrix/src/core/lib/small-frame*`
  (устройство описано в шапке `small-frame.util.ts`); включён только в конструкторе. `app-init` сразу после `Bitrix.start`
  зовёт `beginSmallFrame` (`modules/app/lib/small-frame/small-frame.ts`): сессия `createSmallFrameSession` ставит наблюдатель
  высоты и один раз выравнивает карточку.
- **Полоска над приложением** (28.12.2026): `TOP_GAP_PX` = 20 в `small-frame.ts`. Вплотную к верхнему краю шапка тёмной темы
  сливалась с фоном Битрикса. Положение проверяется вплотную, как раньше, а последним шагом карточка отъезжает назад на
  20 px, и фрейм на столько же ниже видимой области: низ приложения остаётся на экране. Калибровка хранит положение без
  полоски, поэтому прежние записи браузеров годятся. Ширину полоски можно менять одним числом, 0 возвращает вид «вплотную».
- **Свёрнутое окно браузера** (28.12.2026). У свёрнутого окна Chrome на Windows `outerHeight` — несколько десятков пикселей.
  Раньше наблюдатель брал этот размер за настоящий и ужимал фрейм до 560 px: документ карточки укорачивался, браузер
  сбрасывал её прокрутку в ноль, и после разворота менеджер видел карточку с самого верха. Теперь ниже
  `MIN_BROWSER_WINDOW_PX` (200) высоту никто не трогает (`isBrowserWindowMinimized`). Правка общая: «Звонки» и сервисное
  приложение получили её тоже.
- **Экран загрузки.** Выравнивание идёт рядом с загрузкой сделки и обычно заканчивается раньше приложения. Не успело —
  экран загрузки ждёт его не дольше `LOADER_HOLD_AFTER_READY_MS` (800 мс) после готовности приложения, дальше оно
  заканчивается на открытом экране: `useLoaderGate` + чистое решение `isLoaderReleased`
  (`modules/app/lib/loader-gate`). Отметка показа в замере первой загрузки (`reportEntryTarget`) ставится по сигналу
  `bootLoaderRelease`, когда экран загрузки снят.
- **Как выравнивается.** `small-frame-measure.ts` меряет фрейм через IntersectionObserver (корень по умолчанию, работает и в
  чужом origin): `cutTop` — сколько фрейма ушло за верх экрана, `visible` — сколько видно. Автомат
  `small-frame-align.util.ts` (`startAlign` → `nextAlign`, чистые функции) ведёт шаги:
  - `check` — вход с калибровкой: фрейм на 48 px выше запомненной видимой области, карточка в запомненный верх. Сошлось —
    готово, остаётся снять запас высоты (один замер);
  - `approach` — не сошлось (у другой сделки шапка карточки выше или ниже): замер проверки уже несёт поправку. Верх срезан —
    назад на срез. Над фреймом зазор — вперёд на зазор и ещё на 24 px (`ALIGN_ADVANCE_OVERSHOOT`), чтобы верх ушёл за экран:
    срез даёт положение точно, даже если высота области тоже изменилась. До четырёх шагов, прыжка к 500 нет;
  - `grow` — видимая область стала выше запомненной (закрыли полосу загрузок, панель закладок): верх фрейма стоит верно,
    неизвестна только новая высота. Фрейм наращивается на том же месте, до двух шагов (`ALIGN_GROW_EXTRAS`: +200, затем +800
    к цели), пока не выйдет за низ экрана; его видимая высота и есть новая высота области. Прокрутка при этом повторяется
    с тем же числом: пока фрейм был ниже области, карточке могло не хватить длины до него дойти;
  - `probe` — калибровки нет или подводка и наращивание не сошлись: фрейм на 800 px выше, карточка в 500, отсюда
    `offset = scroll − cutTop` и высота видимой области; затем `approach` и контрольный замер `confirm`;
  - `place` — кнопка: карточка сразу ставится в запомненное положение с полоской, высота фрейма не меняется (низ
    приложения не мигает). Верх срезан или низ за экраном — дальше `check`, как на входе.
  Прогон `runAlign` (`small-frame-align.runner.ts`) ждёт, пока два замера подряд совпадут, следит за общим пределом времени
  (4 с) и обрывается сразу, когда наблюдатель молчит (два пустых замера подряд).
- **Калибровка** `{ offset, browserUi, dpr }` лежит в `localStorage` под ключом
  `april:small-frame:v1:<портал>:<placement>`. С ней вход обходится без пробы, а наблюдатель высоты держит
  `outerHeight − browserUi` без полоски над приложением вместо «окно минус 130». Другой масштаб страницы (`dpr`) — калибровка не применяется.
- **Сбой** (нет записей наблюдателя, замеры не сходятся, вышло время, верх фрейма не ушёл за экран при пробе, Битрикс не
  выполнил команду): высота фрейма возвращается (по калибровке, пока замеры её не опровергли, иначе «окно минус 130»),
  в консоли `console.warn('[small-frame] …')`, на экране ошибок нет. Прокрутку откат возвращает наверх только с пробной
  прокрутки 500, куда карточку увели мы и где шапка приложения срезана (`isParkedAtProbe`): и при устойчивом замере, и
  когда наблюдатель молчит или вышло время. Замеры после пробы есть, но расходятся — карточку ведёт сам менеджер, её
  не трогаем. С остальных положений прокрутка не меняется. Каждая команда Битриксу ждёт ответа не дольше 2 с
  (`SMALL_FRAME_COMMAND_TIMEOUT_MS`): порт без ответа выравнивание «идущим» не оставляет.
- **Память о сбое.** Калибровка стирается, только когда замеры с ней разошлись (подводка от неё не сошлась и дело дошло до
  пробы); временный сбой (`timeout`, `no-measure`, `command-failed`) её не трогает. Сбой, при котором карточку успели
  прокрутить, идёт в счёт (`<ключ калибровки>:fails`, `{ logic, transient, at }`), сбои автомата и временные считаются
  раздельно: после двух сбоев автомата подряд или пяти временных подряд выравнивание при входе по этому порталу и виду
  вкладки неделю не запускается, затем одна попытка в неделю до первого успеха. Временный сбой без прокрутки карточки
  в счёт не идёт. Счёт перед записью читается из хранилища заново. Кнопка пробует всегда, успех счёт обнуляет.
- **Хранилище недоступно** (инкогнито, запрет сторонних данных во фрейме; проверка пробной записью
  `isSmallFrameStorageWorking`): калибровку негде хранить, каждый вход шёл бы с пробой. Поэтому вход карточку не двигает,
  высота по правилу «окно минус 130»; кнопка работает, её калибровка живёт до перезагрузки страницы.
- **Кнопка «Развернуть на весь экран»** (`FrameExpandAction` в `ShellActions` и в полосе `FocusHeader`,
  `useAppShell().frameExpand`) повторяет выравнивание. Больше карточку ничто не двигает: менеджер прокрутил её к вкладкам
  Битрикса — так и остаётся; кнопка ⟳ выравнивание не повторяет. Пока выравнивание идёт, кнопка занята (`IconAction busy`:
  `aria-disabled` и `aria-busy`, фокус клавиатуры остаётся на ней), повторные нажатия не проходят.
- **Выключить.** Для всех: `ALIGN_ENABLED = false` в `modules/app/lib/small-frame/small-frame.ts` — высота «окно минус 130»,
  без прокрутки и без кнопки. В одном браузере без выкладки: в консоли фрейма
  `localStorage.setItem('april:small-frame:align', 'off')` и перезагрузка.
- **Тесты** автомата, прогона и сессии — `packages/bitrix/src/core/lib/__tests__/small-frame-*.spec.ts` на модели карточки
  `fake-card.ts` (запуск из `packages/bitrix`: `pnpm exec vitest run src/core/lib`). В Битриксе это локально не воспроизводится.
