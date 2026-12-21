import { violation, type Rule } from '../../model/types';
import { checkComplectWeight } from '../weight';

/** Код нарушения «вес состава не сходится с комплектом» */
export const WEIGHT_MISMATCH_CODE = 'weight/mismatch';

/** Вес состава ПРОФ-комплекта должен сходиться с эталоном; универсальная линейка вес не проверяет. */
export const weightRule: Rule = {
    code: 'weight',
    actions: [],
    validate: (composition, ctx) => {
        const check = checkComplectWeight(composition, ctx);
        if (check.matches) return [];
        return [
            violation(
                WEIGHT_MISMATCH_CODE,
                `Неправильный вес комплекта: ${check.weight} вместо ${check.expected}`,
                'warning',
            ),
        ];
    },
};
