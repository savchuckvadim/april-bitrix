'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { buildProspectScaleView } from '@workspace/april-ui/entity';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import { useSmallDisplay } from '@/modules/app/lib/hooks/use-small-display';
// прямой путь, мимо барреля с UI: шапка живёт в оболочке
import { bxrqActions } from '@/modules/entities/bx-rq/model/BxRqSlice';
import {
    selectClientCard,
    updateClientChoice,
    type ClientChoiceField,
} from '@/modules/entities/client-card';
import { selectInvoiceInnMissing } from '@/modules/entities/offer-document';
import {
    isAtRoute,
    ROUTE_KONSTRUCTOR,
    useFlowSurface,
    useKonstructorNavigation,
} from '@/modules/shared/lib/routing';
import { buildClientIdentity } from '../lib/client-identity.util';

/**
 * Клиент в шапке — те же блоки, что у шапки «Звонков»: компания и сделка
 * ссылками на CRM, прогноз (шкала), статус и тип клиента (чипы), ИНН. Прогноз,
 * статус и тип правятся прямо здесь и пишутся в компанию Битрикса; по типу
 * клиента выбираются реквизиты. ИНН правят в реквизитах: нажатие на него с
 * любого экрана ставит запрос на правку и ведёт на экран реквизитов (там уже —
 * остаётся на нём), а экран открывает правку (`useInnEditRequest`). Когда для
 * счёта ИНН не хватает, блок это подсвечивает.
 */
export const useClientHeader = () => {
    const dispatch = useAppDispatch();
    const nav = useKonstructorNavigation();
    const pathname = usePathname();
    const surface = useFlowSurface();
    const card = useAppSelector(selectClientCard);
    const isInnRequired = useAppSelector(selectInvoiceInnMissing);
    const small = useSmallDisplay();
    const [previewCode, setPreview] = useState<string | null>(null);
    const [pending, setPending] = useState<ClientChoiceField | null>(null);

    const update = async (field: ClientChoiceField, code: string) => {
        setPending(field);
        await dispatch(updateClientChoice(field, code));
        setPending(null);
    };

    const editInn = () => {
        dispatch(bxrqActions.requestInnEdit());
        if (!isAtRoute(pathname, ROUTE_KONSTRUCTOR.REQUISITES, surface)) {
            nav.to(ROUTE_KONSTRUCTOR.REQUISITES);
        }
    };

    return {
        ...buildClientIdentity(card, small),
        prospect: card.prospect
            ? {
                  ...buildProspectScaleView({
                      items: card.prospect.items,
                      current: card.prospect.current,
                      previewCode,
                      isLoading: pending === 'prospect',
                  }),
                  select: (code: string) => void update('prospect', code),
                  setPreview,
              }
            : null,
        status: card.status
            ? {
                  value: card.status.current ?? undefined,
                  options: card.status.items,
                  isLoading: pending === 'status',
                  select: (code: string) => void update('status', code),
              }
            : null,
        clientType: card.clientType
            ? {
                  value: card.clientType.current ?? undefined,
                  options: card.clientType.items,
                  isLoading: pending === 'clientType',
                  select: (code: string) => void update('clientType', code),
              }
            : null,
        inn:
            card.inn === undefined
                ? null
                : {
                      value: card.inn,
                      isRequired: isInnRequired,
                      edit: editInn,
                  },
    };
};
