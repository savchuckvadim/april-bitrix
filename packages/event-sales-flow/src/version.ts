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
];
