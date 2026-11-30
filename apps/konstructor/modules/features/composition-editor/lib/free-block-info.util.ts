import {
    consaltingFreeblocks,
    isConsaltingLockedFreeblock,
    type Composition,
} from '@/modules/entities/composition';

/** Что нужно знать о бесплатном блоке: можно ли его переключать и что подписать */
export interface FreeBlockInfo {
    /** Закреплён консалтингом: галочку не поставить и не снять (в режиме правил) */
    locked: boolean;
    /** Короткая подпись справа от названия; null — подписи нет */
    note: string | null;
}

/** Короткое название консалтинга для подписи блока */
const CONSALTING_SHORT_NAME: Readonly<Record<string, string>> = {
    sovex: 'Советы экспертов',
    pkpremium: 'Правовой консалтинг',
};

const NO_INFO: FreeBlockInfo = { locked: false, note: null };

/**
 * Бесплатный блок наполнения. Блоки выбранного консалтинга отмечены и закрыты
 * с подписью «входит в …»; «2 заключения» и «устные консультации» без
 * консалтинга тоже закрыты: их ставит только выбор консалтинга. Остальные
 * блоки переключаются свободно. В free-режиме правил нет, закрытых блоков тоже.
 */
export const describeFreeBlock = (composition: Composition | null, code: string): FreeBlockInfo => {
    if (!composition) return NO_INFO;
    const checked = composition.freeBlocks.includes(code);
    const givenBy = composition.consalting;
    if (givenBy && checked && consaltingFreeblocks(givenBy).includes(code)) {
        const name = CONSALTING_SHORT_NAME[givenBy] ?? 'консалтинг';
        return { locked: composition.mode === 'rules', note: `входит в ${name}` };
    }
    if (composition.mode !== 'rules' || !isConsaltingLockedFreeblock(composition, code)) {
        return NO_INFO;
    }
    return { locked: true, note: checked ? 'входит в комплект' : 'только с консалтингом' };
};
