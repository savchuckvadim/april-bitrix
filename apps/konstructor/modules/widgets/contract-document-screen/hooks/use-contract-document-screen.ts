'use client';

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    checkContractTemplates,
    contractTemplateKey,
    contractTemplateScopesOf,
    initContractDocument,
    selectContractLayout,
    selectContractUnits,
    selectContractVariantsSettled,
} from '@/modules/entities/contract-document';
import { selectMainRow } from '@/modules/entities/row-set';
import { contractSummaryParts } from '@/modules/features/contract-form';
import { ROUTE_KONSTRUCTOR, useKonstructorNavigation } from '@/modules/shared/lib/routing';

/**
 * Экран договора: на входе — поля сделки из Bitrix и форма с бэка по текущей
 * сборке (и формы договорных единиц, когда варианты продаются вместе); без
 * главной строки экран не имеет смысла. Единицы зависят от настроек сборки и
 * стадий вариантов, поэтому вход их ждёт (selectContractVariantsSettled) и
 * повторяется, когда меняется состав единиц или то, по чему собраны формы
 * (`formRevision`: другой открытый вариант, тип клиента, поставщик с другим
 * НДС). Шаблон
 * спрашивается отдельно и только там, где от его разметки зависит договор: он
 * свой у каждого поставщика, и перечитывать ради него формы незачем.
 */
export const useContractDocumentScreen = () => {
    const dispatch = useAppDispatch();
    const nav = useKonstructorNavigation();
    const hasMainRow = Boolean(useAppSelector(selectMainRow));
    const catalogReady = useAppSelector(state => state.catalog.loading === 'succeeded');
    const variantsSettled = useAppSelector(selectContractVariantsSettled);
    const unitKeys = useAppSelector(state =>
        selectContractUnits(state)
            .units.map(unit => unit.key)
            .join('|'),
    );
    const formRevision = useAppSelector(state => state.contractDocument.formRevision);
    const unitsCount = useAppSelector(state => selectContractUnits(state).units.length);
    const layout = useAppSelector(selectContractLayout);
    const isReady = hasMainRow && catalogReady && variantsSettled;
    const templateKeys = useAppSelector(state =>
        isReady ? contractTemplateScopesOf(state).map(contractTemplateKey).join(' ') : '',
    );

    useEffect(() => {
        if (isReady) void dispatch(initContractDocument());
    }, [isReady, unitKeys, formRevision, dispatch]);

    useEffect(() => {
        if (templateKeys) void dispatch(checkContractTemplates());
    }, [templateKeys, dispatch]);

    return {
        hasMainRow,
        layout,
        unitsCount,
        summary: contractSummaryParts(layout),
        toCreate: () => nav.to(ROUTE_KONSTRUCTOR.START),
    };
};
