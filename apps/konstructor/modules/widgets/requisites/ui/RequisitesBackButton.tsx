'use client';

import { ScreenBackButton } from '@/modules/shared';
import { useRequisitesBack } from '../hooks/use-requisites-back';

/** Стрелка «Назад» в заголовке экрана реквизитов. */
export const RequisitesBackButton = () => {
    const requisites = useRequisitesBack();

    return <ScreenBackButton onClick={requisites.goBack} />;
};
