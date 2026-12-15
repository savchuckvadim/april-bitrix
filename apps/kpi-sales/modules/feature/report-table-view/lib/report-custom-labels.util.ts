import { normalizeIndicatorName } from '@/modules/shared/lib/indicator-labels';
import type { CustomLabelKeys } from './report-column-header.util';

/**
 * Ключи колонок, у которых портал задал своё название (`ev:` / `call:` /
 * `plan:`): пустое после чистки пробелов — не своё.
 */
export const customLabelKeys = (
    labels: Readonly<Record<string, string>>,
): CustomLabelKeys =>
    new Set(
        Object.entries(labels)
            .filter(
                ([, value]) =>
                    typeof value === 'string' &&
                    normalizeIndicatorName(value) !== '',
            )
            .map(([key]) => key),
    );
