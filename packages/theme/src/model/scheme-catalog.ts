/*
 * Каталог схем для палитры: русские названия и группы.
 *
 * Группы (решение владельца 10.12.2026):
 *  · «Классические» — 14 схем, которые меняют только цвета;
 *  · «Новые» — схемы, которые меняют ещё и поведение интерфейса (черты темы,
 *    см. theme-traits.ts). Внутри две подгруппы: «как часть Битрикса» и
 *    «с пасхалками» (у этих в «Звонках» свой фон-призрак и мелкие пасхалки,
 *    в остальных приложениях — только цвета и черты).
 */
import type { ColorScheme } from './color-schemes';

export type ColorSchemeGroupId = 'classic' | 'new';

/** Подгруппа «Новых»: как часть Битрикса / с пасхалками. */
export type ColorSchemeSubgroupId = 'host' | 'easter';

export interface ColorSchemeSubgroup {
    id: ColorSchemeSubgroupId;
    /** Подпись подгруппы в палитре. */
    label: string;
    schemes: readonly ColorScheme[];
}

export interface ColorSchemeGroup {
    id: ColorSchemeGroupId;
    /** Подпись группы в палитре. */
    label: string;
    /** Все схемы группы в порядке показа (подгруппы подряд). */
    schemes: readonly ColorScheme[];
    /** Подгруппы — если группа делится; тогда палитра рисует их отдельно. */
    subgroups?: readonly ColorSchemeSubgroup[];
}

export const COLOR_SCHEME_LABEL: Record<ColorScheme, string> = {
    default: 'Графит',
    blue: 'Синяя',
    violet: 'Фиолетовая',
    pink: 'Розовая',
    green: 'Зелёная',
    yellow: 'Жёлтая',
    orange: 'Оранжевая',
    red: 'Красная',
    bx: 'Голубая',
    beige: 'Бежевая',
    'explosive-pink': 'Фуксия',
    air: 'Воздух',
    claude: 'Терракота',
    aurora: 'Аврора',
    bitrix: 'Битрикс',
    white: 'Белая',
    black: 'Чёрная',
    sociopath: 'Социопат',
    coqueta: 'Кокетка',
    mediterranean: 'Средиземноморье',
    cristal: 'Кристалл',
};

export const COLOR_SCHEME_SUBGROUP_LABEL: Record<ColorSchemeSubgroupId, string> =
    {
        host: 'Как часть Битрикса',
        easter: 'С пасхалками',
    };

const CLASSIC_SCHEMES: readonly ColorScheme[] = [
    'default',
    'blue',
    'violet',
    'pink',
    'green',
    'yellow',
    'orange',
    'red',
    'bx',
    'beige',
    'explosive-pink',
    'air',
    'claude',
    'aurora',
];

const NEW_SUBGROUPS: readonly ColorSchemeSubgroup[] = [
    {
        id: 'host',
        label: COLOR_SCHEME_SUBGROUP_LABEL.host,
        schemes: ['bitrix', 'white'],
    },
    {
        id: 'easter',
        label: COLOR_SCHEME_SUBGROUP_LABEL.easter,
        schemes: ['black', 'sociopath', 'coqueta', 'mediterranean', 'cristal'],
    },
];

/** Подгруппа каждой новой схемы. */
export const NEW_SCHEME_SUBGROUP: Partial<
    Record<ColorScheme, ColorSchemeSubgroupId>
> = {};
NEW_SUBGROUPS.forEach(subgroup => {
    subgroup.schemes.forEach(scheme => {
        NEW_SCHEME_SUBGROUP[scheme] = subgroup.id;
    });
});

/** Группы палитры в порядке показа. Каждая доступная схема — ровно в одной. */
export const COLOR_SCHEME_GROUPS: readonly ColorSchemeGroup[] = [
    { id: 'classic', label: 'Классические', schemes: CLASSIC_SCHEMES },
    {
        id: 'new',
        label: 'Новые',
        schemes: NEW_SUBGROUPS.flatMap(subgroup => subgroup.schemes),
        subgroups: NEW_SUBGROUPS,
    },
];
