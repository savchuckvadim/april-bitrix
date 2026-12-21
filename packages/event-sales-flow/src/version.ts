/**
 * ПРАВИЛО АНТИ-ДРЕЙФА: правка флоу — СНАЧАЛА бэк
 * (back/apps/event-sales/src/event-report), затем синк пакета и обновление
 * FLOW_SOURCE_COMMIT. Пакет — снятая с ЖИВОГО бэка копия, а не форк:
 * содержательные изменения, родившиеся здесь, — дефект процесса.
 * Проверка расхождений: `pnpm diff:back` (scripts/diff-back.mjs).
 */
export const FLOW_PACKAGE_VERSION = '0.1.0';

/**
 * SHA коммита бэка (`git -C back rev-parse HEAD`), с которого пакет снят
 * ЦЕЛИКОМ. Двигается только полным синком: частичный синк его не трогает,
 * а записывается в FLOW_PARTIAL_SYNCS — иначе отметка выдавала бы весь
 * пакет за синхронизированный.
 */
export const FLOW_SOURCE_COMMIT = '8380a8233c00cb952e36e88f6c0e5e5f936318b4';

/** Файл частичного синка: путь пакета и что именно в нём снято с бэка. */
export interface FlowPartialSyncFile {
    /** Путь пакета (`src/...`; каталог — со слэшем в конце). */
    readonly path: string;
    /**
     * `null` — файл (каталог) снят целиком и совпадает с донором с точностью
     * до импортов. Строка — что именно снято и чем отличается от донора:
     * часть файла (остальное осталось от прошлых синков и с бэком может
     * расходиться) или весь файл, но с перечисленной адаптацией.
     */
    readonly part: string | null;
}

/** Частичный синк: какие файлы пакета сняты с какого коммита бэка. */
export interface FlowPartialSync {
    /** SHA коммита бэка, с которого сняты файлы. */
    readonly commit: string;
    /** Тема синка — словами, для следующего синка. */
    readonly scope: string;
    readonly files: readonly FlowPartialSyncFile[];
}

/**
 * Синки ПОСЛЕ FLOW_SOURCE_COMMIT, снятые не целиком. Следующий полный синк
 * переносит весь пакет, двигает FLOW_SOURCE_COMMIT и очищает список.
 */
export const FLOW_PARTIAL_SYNCS: readonly FlowPartialSync[] = [
    {
        commit: '7bde2cda97a25a4c1270f020b19b97ab0267fdf4',
        scope: 'Отчёт о презентации из восьми пунктов (опросник после презентации)',
        files: [
            {
                path: 'src/shared/presentation-survey/',
                part:
                    'целиком; код — с точностью до импортов (порт портала ' +
                    'FlowPortalSource вместо PortalModel, коды реестра из типов ' +
                    'пакета); спеки __tests__ — с адаптацией под vitest: jest → vi, ' +
                    '«!» у элементов массива, переносы строк форматтера, путь ' +
                    'импорта PRESENTATION_SURVEY_FIELD_CODES',
            },
            { path: 'src/services/entity/event-report-contact-post.ts', part: null },
            { path: 'src/__tests__/event-report-contact-post.spec.ts', part: null },
            {
                path: 'src/__tests__/event-report-presentation-report.spec.ts',
                part: 'целиком; Logger → AppLogger пакета, jest → vi',
            },
            {
                path: 'src/__tests__/event-report-survey-golden.spec.ts',
                part:
                    'целиком; пути импорта, заглушка батча — flush() порта ' +
                    'пакета вместо api.callBatchWithConcurrency',
            },
            {
                path: 'src/__tests__/event-report-contact-fields.spec.ts',
                part: 'только кейс «новые пункты отчёта: на контакте пишется только заведённое поле»',
            },
            {
                path: 'src/__tests__/event-report-lead-request-sync.spec.ts',
                part:
                    'только кейс «новые пункты отчёта о презентации доезжают ' +
                    'на связанный лид» (заглушка батча — flush() порта пакета)',
            },
            {
                path: 'src/__tests__/side-flow-job.spec.ts',
                part: 'только ожидание PRES_5K_SUMMARY: сводку «Пять К» собирает поток',
            },
            {
                path: 'src/zpr-flow/__tests__/zpr-survey-snapshot.spec.ts',
                part: 'только кейс «восемь пунктов без сводок — ЗПР получает собранные потоком сводки»',
            },
            {
                path: 'src/types/pbx-sales-event-field.type.ts',
                part: 'два поля реестра: op_pres_interlocutor_post, op_pres_company_plan',
            },
            {
                path: 'src/shared/pbx-presentation-smart/type/pbx-presentation-smart.type.ts',
                part:
                    'поля PRES_INTERLOCUTOR_POST и PRES_COMPANY_PLAN (в конце ' +
                    'PRESENTATION_SMART_FIELDS), их пары в SURVEY_ANSWER_MIRROR ' +
                    'и описание состава PRESENTATION_SMART_SURVEY_MIRROR',
            },
            {
                path: 'src/services/context/event-report.context.ts',
                part:
                    'только геттер presentationSurvey (сводки поверх карточек: ' +
                    'withPresentationSurveySummaries + readStoredPresentationSurvey)',
            },
            {
                path: 'src/services/entity/event-report-contact-fields.model.ts',
                part: 'только applyPresentation: «Должность» контакта (contactPostFromSurvey)',
            },
            {
                path: 'src/services/entity/event-report-entity-fields.model.ts',
                part: 'только комментарий к PRESENTATION_SURVEY_FIELD_CODES',
            },
            {
                path: 'src/services/init/resolve-context.ts',
                part: 'только комментарий к buildDealListSelect (ответов анкеты в select нет)',
            },
            {
                path: 'src/dto/event-sale-flow/presentation.dto.ts',
                part: 'только описания полей PresentationSurveyAnswersDto',
            },
            {
                path: 'src/dto/event-sale-flow/report.dto.ts',
                part: 'только описание поля description',
            },
        ],
    },
    {
        commit: '3dabf3d3f103a4605707d405c9e312c64ba65664',
        scope: '«Желание работать с Гарантом»: третий выбор «Не выяснил»',
        files: [
            {
                path: 'src/shared/presentation-survey/presentation-survey.report.ts',
                part:
                    'целиком; код — с точностью до импортов (коды реестра из ' +
                    'типов пакета)',
            },
            {
                path: 'src/shared/presentation-survey/__tests__/presentation-survey.report.spec.ts',
                part: null,
            },
            {
                path: 'src/shared/presentation-survey/__tests__/presentation-survey.summary.spec.ts',
                part: null,
            },
        ],
    },
    {
        commit: '2455ae5965c38eb006f52e860a835a4ab7806c8d',
        scope: 'Признаки события и тип клиента в записях KPI и «ОП История» (отчёт alfacentr, этапы 1–2)',
        files: [
            {
                path: 'src/shared/event-tags/event-tags.const.ts',
                part: null,
            },
            {
                path: 'src/shared/event-tags/__tests__/event-tags.const.spec.ts',
                part: null,
            },
            {
                path: 'src/shared/client-type/',
                part:
                    'client-type.const.ts, client-type-field.map.ts, ' +
                    'client-type-snapshot.ts и спека снимка — целиком; код с ' +
                    'точностью до импортов (порт портала FlowPortalSource ' +
                    'вместо PortalModel, коды реестра из типов пакета)',
            },
            {
                path: 'src/services/kpi-list/event-report-kpi-signs.ts',
                part:
                    'целиком, кроме гейта !ctx.isTmcMode в isTakenToWorkReport: ' +
                    'режима ТМЦ в контексте пакета нет (package-adapted)',
            },
            {
                path: 'src/__tests__/event-report-kpi-signs.spec.ts',
                part: 'целиком; путь импорта типа payload',
            },
            {
                path: 'src/services/kpi-list/event-report-kpi-payload.builder.ts',
                part: 'только assemble: поля tags и client_type, импорт kpiRecordTags',
            },
            {
                path: 'src/services/context/event-report.context.ts',
                part: 'только kpiSigns / setKpiSigns (снимок признаков записи)',
            },
            {
                path: 'src/shared/kpi-list-flow/type/kpi-event-payload.type.ts',
                part: 'только поля tags и client_type в KpiEventScalarValues',
            },
            {
                path: 'src/shared/kpi-list-flow/models/kpi-event-item.model.ts',
                part: 'только appendScalars: пустой массив многозначного поля не пишется',
            },
            {
                path: 'src/services/init/resolve-context.ts',
                part: 'только DEAL_KPI_SNAPSHOT_FIELD_CODES в buildDealListSelect',
            },
            {
                path: 'src/dto/event-sale-flow/report.dto.ts',
                part: 'только поле tags',
            },
            {
                path: 'src/use-cases/execute-event-report.use-case.ts',
                part:
                    'только setKpiSigns: каталог приходит готовым в ' +
                    'FlowSettings.eventTags (у бэка — EventReportSettingsResolver.eventTags)',
            },
        ],
    },
    {
        commit: 'f9d4e8e44a55e9061558852d821284f0ddd66ff5',
        scope:
            'Отчёт alfacentr после слияния: один строгий шаблон кода признака ' +
            '(isEventTagCode, eventTagTitles) и новое правило «Взят в работу» ' +
            '(любой план, в работе/отложено, основная может уже быть)',
        files: [
            {
                path: 'src/shared/event-tags/event-tags.const.ts',
                part: null,
            },
            {
                path: 'src/shared/event-tags/__tests__/event-tags.const.spec.ts',
                part: null,
            },
            {
                path: 'src/services/kpi-list/event-report-kpi-signs.ts',
                part:
                    'весь файл; адаптация прежняя — гейт !ctx.isTmcMode срезан ' +
                    '(режима ТМЦ в контексте пакета нет)',
            },
            {
                path: 'src/__tests__/event-report-kpi-signs.spec.ts',
                part: null,
            },
        ],
    },
    {
        commit: 'e9b5c0cfbf97c044457fbdc308590f35fe7f33a9',
        scope:
            'Запись таймлайна отчёта (решение владельца 10.12.2026): комментарий ' +
            'сверху, следующий шаг, остальное, связи внизу, без даты отправки. ' +
            'Сервис таймлайна перенесён в пакет вместо устаревшей gsirk-only ' +
            'EventReportEntityHistoryService (у бэка её уже нет)',
        files: [
            { path: 'src/services/timeline/event-report-timeline.formatter.ts', part: null },
            { path: 'src/services/timeline/event-report-timeline.links.ts', part: null },
            {
                path: 'src/services/timeline/event-report-timeline.service.ts',
                part:
                    'целиком, кроме строки «Назначено сотруднику» (в пакетной ' +
                    'пометке режима руководителя нет employee) и пометки ТМЦ ' +
                    'departmentMarker (ТМЦ-поток в пакет не перенесён)',
            },
            { path: 'src/shared/batch/timeline-text.ts', part: null },
            { path: 'src/shared/bitrix/crm-entity-name.util.ts', part: null },
            { path: 'src/__tests__/event-report-timeline.formatter.spec.ts', part: null },
            {
                path: 'src/__tests__/event-report-timeline.service.spec.ts',
                part:
                    'целиком; jest.fn → vi.fn; без проверки «#» → %23: пакетный ' +
                    'toBatchSafeText «#» не экранирует (дрейф batch-text, отдельный синк)',
            },
            {
                path: 'src/types/event-report.event-codes.ts',
                part: 'фразы EVENT_REPORT_EVENT_FAIL_PHRASE / MOVED_PHRASE и eventFailPhrase / eventMovedPhrase',
            },
            {
                path: 'src/shared/lib/date/bitrix-datetime.ts',
                part: 'только метод toRuHumanFullDateTime',
            },
            {
                path: 'src/services/acting-manager/acting-manager.mark.ts',
                part: 'только LABEL_EMPLOYEE и actingManagerEmployeeLabel',
            },
            {
                path: 'src/use-cases/execute-event-report.use-case.ts',
                part: 'только EventReportTimelineService.queue(ctx, deals) вместо истории gsirk',
            },
            {
                path: 'src/__tests__/event-report-use-case-batch-seam.spec.ts',
                part: 'только мок EventReportTimelineService вместо истории',
            },
        ],
    },
    {
        commit: '0fc74250bd94de6e3568fd3e8ef88bf03f32d96e',
        scope: 'Таймлайн: автоназвание «от <дата>» отсеивается по шаблону, без happenedAt',
        files: [
            { path: 'src/services/timeline/event-report-timeline.formatter.ts', part: null },
            {
                path: 'src/services/timeline/event-report-timeline.service.ts',
                part: 'только снятое поле happenedAt (прочие адаптации — прошлый синк)',
            },
            { path: 'src/__tests__/event-report-timeline.formatter.spec.ts', part: null },
        ],
    },
    {
        commit: '9d65c1e1576a384da016377f728bdb705634e98a',
        scope: 'Нерезультативный отчёт по задаче-презентации — презентация не проведена',
        files: [
            {
                path: 'src/services/context/event-report.context.ts',
                part: 'только геттер isPresentationDone',
            },
            {
                path: 'src/__tests__/event-report-pres-noresult-not-done.spec.ts',
                part: 'целиком; импорт describe/expect/it из vitest',
            },
        ],
    },
    // Кто пишет на прямом пути (ревью 21.12.2026, поправка к заданию «при
    // прямой доставке сделку пишет пакет» — это неверно): при дефолтной карте
    // прав (allowKpiWrites / allowPresDealWrites / allowXoDealWrites = false,
    // apps/event-sales direct-capability.ts) основную сделку, её поле
    // op_sale_source и записи KPI / «ОП История» пишет отложенный исполнитель
    // СЕРВЕРА кодом бэка; пакет пишет только поля сущностей (entity-flow),
    // задачу, историю/таймлайн и прочее ядро. Снятые здесь saleFields и
    // kpiRecordTags на проде не исполняются. Писатели сделки и KPI пакета
    // отстают от бэка (pendingUpdate/BaseDealUpdateWriter,
    // newBaseDealClientFields, контакт сценария, toBatchSafeText, гейты ТМЦ,
    // uniqueRecordTags, признаки по истории) — перед включением этих прав
    // нужен полный синк их с бэка.
    {
        commit: 'ae1b9ead3dfa58ce2a84323f60936ede35c3a11a',
        scope:
            'Источники продажи (21.12.2026, бэк 5c2571f7 и правки ревью до ' +
            'ae1b9ead): несколько, псевдотип «sale» в каталоге признаков, ' +
            'sale.sources отдельно от report.tags (разбор присланного — ' +
            'toTagCodes), запись на финал «Продажа» и в поле основной сделки ' +
            'op_sale_source',
        files: [
            {
                path: 'src/shared/event-tags/event-tags.const.ts',
                part:
                    'целиком; вместе с источниками приехал и автопризнак ' +
                    '«На решение» (sent_to_decision) из прошлых коммитов бэка',
            },
            {
                path: 'src/shared/event-tags/__tests__/event-tags.const.spec.ts',
                part: 'целиком; путь импорта ../event-tags.const',
            },
            { path: 'src/shared/lib/deal-finance/sale-source-field.ts', part: null },
            {
                path: 'src/shared/lib/deal-finance/__tests__/sale-source-field.spec.ts',
                part: null,
            },
            {
                path: 'src/services/sale-source/sale-source.ts',
                part:
                    'целиком; saleSourceDealFieldId — через порт ' +
                    '(getEntityFieldByCode(\'deal\') + getFieldBitrixId) вместо ' +
                    'PortalModel.getDealFieldBitrixIdByCode — то же правило',
            },
            {
                path: 'src/services/kpi-list/event-report-kpi-signs.ts',
                part:
                    'только manualRecordTags, saleSourceRecordTags и сборка tags ' +
                    'в kpiRecordTags (с дедупом); «Взят в работу» / «На решение» ' +
                    'по истории (17.12.2026) не перенесены',
            },
            {
                path: 'src/services/deal/sales-base-deal.service.ts',
                part:
                    'только источники в saleFields (reportSaleSources + ' +
                    'saleSourceDealFields); обновление сделки у пакета — по-прежнему ' +
                    'в пачку, без pendingUpdate',
            },
            { path: 'src/dto/event-sale-flow/sale.dto.ts', part: 'только поле sources' },
            {
                path: 'src/types/pbx-sales-event-field.type.ts',
                part: 'одно поле реестра: op_sale_source',
            },
            {
                path: 'src/__tests__/event-report-sale-source.spec.ts',
                part:
                    'целиком; пути импорта, фейк портала — порт пакета вместо ' +
                    'getDealFieldBitrixIdByCode',
            },
            {
                path: 'src/__tests__/sales-base-deal.sale-source.spec.ts',
                part:
                    'кейсы 1:1; jest → vi, поля читаются из deal.update пачки ' +
                    '(у пакета нет pendingUpdate), фейк портала — порт пакета, ' +
                    'toHaveProperty(\'\') → Object.keys (vitest не берёт пустой путь)',
            },
        ],
    },
];
