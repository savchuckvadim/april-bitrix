'use client';

import { useDigestData } from '../../lib/digest-data.context';
import { digestTabBodyState } from '../../lib/digest-tab-sections';
import type { DigestTabKey } from '../../lib/digest-tabs';

/**
 * Что показать в карточке виджета: содержимое или, пока раздел подвкладки
 * ещё считается, — «загружается…» (сбой — «не загрузилось»).
 */
export const useDigestSection = (widget: DigestTabKey) => {
    const { parts } = useDigestData();
    return digestTabBodyState(widget, parts);
};
