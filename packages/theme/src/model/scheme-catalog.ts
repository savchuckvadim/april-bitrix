/*
 * Каталог схем для палитры: русские названия и группы.
 *
 * Группы (решение владельца 10.12.2026):
 *  · «Классические» — 14 схем, которые меняют только цвета;
 *  · «Новые» — схемы, которые меняют ещё и поведение интерфейса (черты темы,
 *    см. theme-traits.ts). Внутри две подгруппы: «как часть Битрикса» и
 *    «с пасхалками».
 *
 * Схемы «с пасхалками» уже названы и получили id, но в ColorScheme их нет:
 * пока у схемы нет CSS, выбрать её нельзя — класс на <html> ни на что бы не
 * повлиял. Когда CSS появится (этап B), id переезжает в ColorSchemes и в
 * группу «Новые».
 */
import type { ColorScheme } from './color-schemes';

export type ColorSchemeGroupId = 'classic' | 'new';

/** Подгруппа «Новых»: как часть Битрикса / с пасхалками. */
export type ColorSchemeSubgroupId = 'host' | 'easter';

export interface ColorSchemeGroup {
    id: ColorSchemeGroupId;
    /** Подпись группы в палитре. */
    label: string;
    schemes: readonly ColorScheme[];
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
};

export const COLOR_SCHEME_SUBGROUP_LABEL: Record<ColorSchemeSubgroupId, string> =
    {
        host: 'Как часть Битрикса',
        easter: 'С пасхалками',
    };

/** Схемы, которые будут: id и названия зарезервированы, в палитре не видны. */
export type PlannedColorScheme =
    | 'black'
    | 'sociopath'
    | 'coqueta'
    | 'mediterranean'
    | 'cristal';

export interface PlannedColorSchemeInfo {
    label: string;
    subgroup: ColorSchemeSubgroupId;
}

export const PLANNED_COLOR_SCHEMES: Record<
    PlannedColorScheme,
    PlannedColorSchemeInfo
> = {
    black: { label: 'Чёрная', subgroup: 'easter' },
    sociopath: { label: 'Социопат', subgroup: 'easter' },
    coqueta: { label: 'Кокетка', subgroup: 'easter' },
    mediterranean: { label: 'Средиземноморье', subgroup: 'easter' },
    cristal: { label: 'Кристалл', subgroup: 'easter' },
};

/** Подгруппа каждой новой схемы — порядок в палитре идёт по подгруппам. */
export const NEW_SCHEME_SUBGROUP: Partial<
    Record<ColorScheme, ColorSchemeSubgroupId>
> = {
    bitrix: 'host',
    white: 'host',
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

const NEW_SCHEMES: readonly ColorScheme[] = ['bitrix', 'white'];

/** Группы палитры в порядке показа. Каждая доступная схема — ровно в одной. */
export const COLOR_SCHEME_GROUPS: readonly ColorSchemeGroup[] = [
    { id: 'classic', label: 'Классические', schemes: CLASSIC_SCHEMES },
    { id: 'new', label: 'Новые', schemes: NEW_SCHEMES },
];
