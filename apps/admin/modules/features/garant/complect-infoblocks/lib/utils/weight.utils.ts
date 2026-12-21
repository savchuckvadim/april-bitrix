import { InfoblockListItem } from '@/modules/entities/garant/infoblock/model';

/** Минимум полей группы, нужный для решения «входит ли блок в вес» */
export interface WeightGroupInfo {
    id: string;
    code?: string | null;
    type?: string | null;
    productType?: string | null;
}

/** Группы, блоки которых конструктор не учитывает в весе комплекта */
const NON_WEIGHT_GROUP_KINDS = new Set(['lt', 'consalting', 'star', 'free']);

/**
 * Блок не участвует в весе комплекта (правило конструктора compositionWeight):
 * бесплатные блоки, LT-сервисы, консалтинг и СТАР весят 0.
 */
export const isNonWeightInfoblock = (
    infoblock: InfoblockListItem,
    groups: WeightGroupInfo[] = []
): boolean => {
    if (infoblock.isFree) return true;
    const group = groups.find((g) => g.id === infoblock.group_id);
    if (!group) return false;
    return [group.type, group.productType, group.code].some(
        (kind) => !!kind && NON_WEIGHT_GROUP_KINDS.has(kind.toLowerCase())
    );
};

/**
 * Вычисляет вес инфоблока с учетом того, входит ли он в пакет
 */
export const getInfoblockWeight = (
    infoblock: InfoblockListItem,
    selectedInfoblockIds: Set<string>,
    allInfoblocks: InfoblockListItem[]
): number => {
    const weight = parseFloat(infoblock.weight?.toString() || '0');

    // Если инфоблок входит в пакет (имеет parent_id), проверяем, выбран ли пакет
    if (infoblock.packages && infoblock.packages?.length > 0) {

        for (const parentPckg of infoblock.packages) {
            const parentId = parentPckg.id as string;
            if (selectedInfoblockIds.has(parentId)) {
                return 0;
            }
        }
        return weight;
    }

    return weight;
};

/**
 * Вычисляет общий вес выбранных инфоблоков
 */
export const calculateTotalWeight = (
    selectedInfoblockIds: Set<string>,
    allInfoblocks: InfoblockListItem[],
    groups: WeightGroupInfo[] = []
): number => {
    let totalWeight = 0;
    const processedInfoblocks = new Set<string>();

    selectedInfoblockIds.forEach((id) => {
        if (processedInfoblocks.has(id)) return;

        const infoblock = allInfoblocks.find(ib => ib.id === id);
        if (infoblock) {
            if (isNonWeightInfoblock(infoblock, groups)) {
                processedInfoblocks.add(id);
                return;
            }
            // Если это пакет, берем его вес
            if (infoblock.isPackage) {
                totalWeight += parseFloat(infoblock.weight?.toString() || '0');
                processedInfoblocks.add(id);
            } else {
                // Если это обычный инфоблок, проверяем, не входит ли он в выбранный пакет
                const weight = getInfoblockWeight(infoblock, selectedInfoblockIds, allInfoblocks);
                totalWeight += weight;
                processedInfoblocks.add(id);
            }
        }
    });

    return totalWeight;
};

/**
 * Проверяет соответствие веса выбранных инфоблоков весу комплекта
 */
export const checkWeightMatch = (
    totalWeight: number,
    complectWeight: number,
    tolerance: number = 0.01
): { matches: boolean; difference: number } => {
    const difference = totalWeight - complectWeight;
    const matches = Math.abs(difference) < tolerance;
    return { matches, difference };
};
