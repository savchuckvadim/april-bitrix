'use client';

import { useQuery } from '@tanstack/react-query';
import { FEATURES_KEY } from '../../consts/query-keys.const';
import { FeaturesHelper } from '../api/features-helper';

const helper = new FeaturesHelper();

/** Части приложения и возможности портала: что нужно и что уже стоит. */
export const usePortalFeatures = (portalId: number) =>
    useQuery({
        queryKey: [...FEATURES_KEY, portalId],
        queryFn: () => helper.get(portalId),
        retry: 1,
    });
