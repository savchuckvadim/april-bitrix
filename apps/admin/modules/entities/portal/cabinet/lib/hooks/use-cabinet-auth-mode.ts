'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { CabinetAuthModeHelper } from '../api/cabinet-auth-mode-helper';
import { parseCheckFromError } from '../view/auth-mode';
import type { CabinetAuthCheck, CabinetSwitchableAuthMode } from '../../model';

const helper = new CabinetAuthModeHelper();
const KEY = ['portal-cabinet-auth-mode'] as const;
/** Ключ карточки кабинета — см. `useCabinetCard`. */
const CARD_KEY = ['portal-cabinet'] as const;

const SUCCESS_TEXT: Record<CabinetSwitchableAuthMode, string> = {
    app: 'Портал переведён на OAuth',
    webhook: 'Портал возвращён на вебхук',
};

/** Режим доступа к порталу, проверка готовности к OAuth и переключение. */
export const useCabinetAuthMode = (portalId: number) => {
    const qc = useQueryClient();
    const [check, setCheck] = useState<CabinetAuthCheck | null>(null);

    const modeQuery = useQuery({
        queryKey: [...KEY, portalId],
        queryFn: () => helper.get(portalId),
    });

    const checkMutation = useMutation({
        mutationFn: () => helper.check(portalId),
        onSuccess: setCheck,
        onError: error =>
            toast.error('Проверка не выполнена', { description: getApiErrorMessage(error) }),
    });

    const switchMutation = useMutation({
        mutationFn: (mode: CabinetSwitchableAuthMode) => helper.switchTo(portalId, mode),
        onSuccess: (_state, mode) => {
            toast.success(SUCCESS_TEXT[mode]);
            setCheck(null);
            void qc.invalidateQueries({ queryKey: [...KEY, portalId] });
            void qc.invalidateQueries({ queryKey: [...CARD_KEY, portalId] });
        },
        onError: error => {
            const failed = parseCheckFromError(error);
            if (failed) {
                setCheck(failed);
                toast.error('Портал не готов к OAuth', {
                    description: 'Смотрите шаги проверки ниже',
                });
                return;
            }
            toast.error('Режим не изменён', { description: getApiErrorMessage(error) });
        },
    });

    return {
        mode: modeQuery.data?.mode,
        isLoading: modeQuery.isLoading,
        check,
        runCheck: () => checkMutation.mutate(),
        isChecking: checkMutation.isPending,
        switchTo: (mode: CabinetSwitchableAuthMode) => switchMutation.mutate(mode),
        isSwitching: switchMutation.isPending,
    };
};
