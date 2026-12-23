import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
// Прямой путь (не барель фичи): нужна одна чистая функция.
import { getReportDataNeeds } from '@/modules/feature/report-flow/lib/report-data-needs.util';

/**
 * Состояние источника данных отчёта: идёт ли загрузка, приходил ли ответ,
 * упал ли запрос по действующему фильтру.
 */
export interface DownloadSourceState {
    isLoading: boolean;
    isFetched: boolean;
    /** Запрос по действующему фильтру упал — данных для файла нет. */
    isFailed?: boolean;
    /**
     * На экране цифры прошлого раза из браузера (снимок): свежий расчёт ещё
     * идёт или не удался. В файл они не идут — там нет пометки «Цифры на …»,
     * и прошлые числа выглядели бы свежими.
     */
    isSnapshot?: boolean;
    /**
     * На экране предварительные цифры (отчёт по частям): итог ещё считается,
     * часть колонок может быть «…». В файл они не идут — по той же причине.
     */
    isProvisional?: boolean;
}

/** Источники данных отчёта, которые уходят в файл. */
export type DownloadSourceName = 'events' | 'callings';

/** Состояние обоих источников для выгрузки. */
export type DownloadSources = Readonly<
    Record<DownloadSourceName, DownloadSourceState>
>;

export interface DownloadAvailability {
    /** На вкладке есть что выгружать — кнопка показывается. */
    visible: boolean;
    /** Данные для выгрузки загружены — кнопка активна. */
    ready: boolean;
}

/**
 * Данные источника можно выгружать: пришли, не перезапрашиваются, не упали
 * и окончательные (не снимок прошлого раза и не предварительные цифры).
 * Одно правило для Excel и для CSV блоков.
 */
export const isDownloadSourceLoaded = (source: DownloadSourceState): boolean =>
    source.isFetched &&
    !source.isLoading &&
    !source.isFailed &&
    !source.isSnapshot &&
    !source.isProvisional;

/**
 * Можно ли выгрузить отчёт в Excel. Excel — зеркало экрана: вкладки отчёта
 * выгружают события и звонки, «Финансы» — свои листы. У «Дайджеста» и «AI
 * аналитики» выгрузки нет: их данные в Excel не попадают, а события и
 * звонки на этих вкладках не загружаются (запросы идут только для своей
 * вкладки). Пока нужные вкладке данные ещё считаются или не загрузились,
 * кнопка неактивна — иначе в файл ушёл бы пустой отчёт с нулями; пока
 * на экране снимок прошлого раза или предварительные цифры — тоже (ждём
 * свежих, окончательных цифр).
 */
export const resolveDownloadAvailability = (
    type: EReportType,
    sources: DownloadSources,
): DownloadAvailability => {
    if (type === EReportType.FINANCE) return { visible: true, ready: true };

    const needs = getReportDataNeeds(type);
    if (!needs.events && !needs.callings) {
        return { visible: false, ready: false };
    }
    return {
        visible: true,
        ready:
            (!needs.events || isDownloadSourceLoaded(sources.events)) &&
            (!needs.callings || isDownloadSourceLoaded(sources.callings)),
    };
};

/**
 * Можно ли выгрузить CSV блока отчёта — по тому же правилу, что Excel: все
 * источники блока загружены и окончательные. Пока на экране предварительные
 * цифры или снимок прошлого раза, кнопка неактивна: в файле нет ни пометки
 * «предварительно», ни времени, а колонок, которые ещё считаются, в нём
 * нет вовсе.
 */
export const isCsvDownloadReady = (
    names: readonly DownloadSourceName[],
    sources: DownloadSources,
): boolean => names.every(name => isDownloadSourceLoaded(sources[name]));
