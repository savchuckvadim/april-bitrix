/**
 * Бесплатные спутники: бесплатный блок, который идёт вместе с платным.
 * Отметили платный блок по правилам, и спутник встаёт в состав сам; сняли
 * последний платный блок, и спутник уходит. Состав, собранный целым набором
 * («Максимум»), получает тех же спутников.
 *
 * Пары заданы кодами: связь «платный блок → бесплатный» каталог не передаёт.
 */
export interface FreeCompanion {
    /** Код бесплатного блока */
    code: string;
    /** Платные блоки: любой из них ставит спутника */
    parents: readonly string[];
    /**
     * Сам по себе блок не предлагается: в списке бесплатных он есть, только пока
     * в составе стоит платный. Флаг «Отображается» для него не важен
     */
    needsParent: boolean;
    /** У комплектов ПРОФ не снимается, пока платный блок в составе */
    lockedInProf: boolean;
    addedNotice: string;
    removedNotice: string;
}

const FREE_COMPANIONS: readonly FreeCompanion[] = [
    {
        code: 'online2',
        parents: ['lv', 'la', 'laa'],
        needsParent: false,
        lockedInProf: true,
        addedNotice: 'Добавлен онлайн-архив арбитражных судов',
        removedNotice: 'Убран онлайн-архив арбитражных судов',
    },
    {
        code: 'online1',
        parents: ['lgeneral'],
        needsParent: false,
        lockedInProf: true,
        addedNotice: 'Добавлен архив практики мировых судей',
        removedNotice: 'Убран архив практики мировых судей',
    },
    // «Гарант ЧекФарм» по прайсу Гаранта подключается к блоку «ГАРАНТ-ИнФарм»
    {
        code: 'chekfarm',
        parents: ['infarm'],
        needsParent: true,
        lockedInProf: false,
        addedNotice: 'Добавлен сервис «Гарант ЧекФарм»',
        removedNotice: 'Убран сервис «Гарант ЧекФарм»',
    },
];

/** Описание спутника по коду бесплатного блока; undefined: блок самостоятельный */
export const freeCompanionOf = (freeBlock: string): FreeCompanion | undefined =>
    FREE_COMPANIONS.find(companion => companion.code === freeBlock);

/** Спутники, которых ставит платный блок с этим кодом */
export const companionsOfBlock = (code: string): FreeCompanion[] =>
    FREE_COMPANIONS.filter(companion => companion.parents.includes(code));

/** Коды спутников, положенных набору платных блоков */
export const freeCompanionsFor = (codes: readonly string[]): string[] =>
    FREE_COMPANIONS.filter(companion => companion.parents.some(parent => codes.includes(parent))).map(
        companion => companion.code,
    );
