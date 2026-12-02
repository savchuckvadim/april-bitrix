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

/** Частичный синк: какие пути пакета сняты с какого коммита бэка. */
export interface FlowPartialSync {
    /** SHA коммита бэка, с которого сняты пути. */
    readonly commit: string;
    /** Что синхронизировано — словами, для следующего синка. */
    readonly scope: string;
    /** Пути пакета (`src/...`; каталог — со слэшем в конце). */
    readonly paths: readonly string[];
}

/**
 * Синки ПОСЛЕ FLOW_SOURCE_COMMIT, снятые не целиком. Следующий полный синк
 * переносит весь пакет, двигает FLOW_SOURCE_COMMIT и очищает список.
 */
export const FLOW_PARTIAL_SYNCS: readonly FlowPartialSync[] = [
    {
        commit: '7bde2cda97a25a4c1270f020b19b97ab0267fdf4',
        scope:
            'Отчёт о презентации из восьми пунктов (опросник после ' +
            'презентации): анкета, реестр полей, смарт «Презентации», ' +
            'сводки в контексте отчёта, должность контакта',
        paths: [
            'src/shared/presentation-survey/',
            'src/types/pbx-sales-event-field.type.ts',
            'src/shared/pbx-presentation-smart/type/pbx-presentation-smart.type.ts',
            'src/services/context/event-report.context.ts',
            'src/services/entity/event-report-contact-fields.model.ts',
            'src/services/entity/event-report-contact-post.ts',
            'src/services/entity/event-report-entity-fields.model.ts',
            'src/services/init/resolve-context.ts',
            'src/dto/event-sale-flow/presentation.dto.ts',
            'src/dto/event-sale-flow/report.dto.ts',
        ],
    },
];
