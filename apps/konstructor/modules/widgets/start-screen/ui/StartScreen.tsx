'use client';

import { ActionTile } from '@workspace/april-ui/actions';
import { ToneBadge } from '@workspace/april-ui/badges';
import { Screen, ScreenHeader } from '@/modules/shared';
import { useStartScreen } from '../hooks/use-start-screen';

/** Старт нового предложения: Избранное · Акции · Создать, в сделке без сборки — ещё «Счёт». */
export const StartScreen = () => {
    const start = useStartScreen();

    return (
        <Screen>
            <ScreenHeader
                title="Новое предложение"
                description="Выберите, с чего начать сборку."
            />
            <div className={start.gridClass}>
                {start.actions.map(action => (
                    <ActionTile
                        key={action.route}
                        icon={action.icon}
                        tone={action.tone}
                        title={action.title}
                        description={action.description}
                        badge={
                            action.soon ? (
                                <ToneBadge tone="muted" variant="soft">
                                    скоро
                                </ToneBadge>
                            ) : null
                        }
                        disabled={action.soon}
                        onClick={() => start.open(action)}
                    />
                ))}
            </div>
        </Screen>
    );
};
