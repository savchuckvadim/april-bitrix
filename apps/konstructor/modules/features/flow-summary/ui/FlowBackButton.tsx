'use client';

import { ScreenBackButton } from '@/modules/shared';
import { useFlowStepActions } from '../hooks/use-flow-step-actions';

/**
 * «Назад» на предыдущий шаг. В заголовке экрана стоит на одном месте; над
 * липкой карточкой итога она ездила вместе с прокруткой.
 */
export const FlowBackButton = () => {
    const step = useFlowStepActions();
    if (!step.canGoBack) return null;

    return <ScreenBackButton onClick={step.goBack} />;
};
