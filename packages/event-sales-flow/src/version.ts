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
     * до импортов. Строка — снята только эта часть, остальное в файле
     * осталось от прошлых синков и с бэком может расходиться.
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
            { path: 'src/shared/presentation-survey/', part: null },
            { path: 'src/services/entity/event-report-contact-post.ts', part: null },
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
];
