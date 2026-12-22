'use client';

import { useEffect, useState } from 'react';
import { cn } from '@workspace/ui/lib/utils';
import { BootPreloaderGate } from '@workspace/april-ui/feedback';
import { PreloaderScreen } from '@workspace/april-ui';
import { EntityHeader } from '@/modules/widgets/EntityBar';
import { useFlowShowcasePreload } from '@/modules/processes/event/lib/hooks/use-flow-showcase-preload';

import { useApp } from '../lib/hooks/app';
import { useAppSelector } from '../lib/hooks/redux';
import { useUiDensity } from '../lib/hooks/use-ui-density';
import { APP_SCROLL_CONTAINER_ID } from '../consts/app-scroll';
import { AppFrame } from './AppFrame';
import { AppGuardScreen } from './AppGuardScreen';
import { NoFrameUserScreen } from './NoFrameUserScreen';
import { NO_FRAME_USER_ERROR } from '../consts/init-errors';
import { ThemeBackdrop } from './ThemeBackdrop';
import { store } from '../model/store';

export const App = ({ children }: { children: React.ReactNode }) => {
    const { initialized, isLoading, isClient } = useApp();
    const guard = useAppSelector(s => s.app.guard);
    const noFrameUser = useAppSelector(
        s => s.app.error.status && s.app.error.message === NO_FRAME_USER_ERROR,
    );
    // Вкладка задачи течёт по контенту; остальные — каркас на высоту фрейма
    // (во вкладке карточки — со скруглённой рамкой, как в конструкторе).
    const { isSelfSized, isTight } = useUiDensity();

    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    useEffect(() => {
        if (isClient) {
            if (isMounted) {
                if (typeof window !== 'undefined') {
                    (window as any).store = store;
                }
            }
        }
    }, [isMounted]);

    const isReady = isClient && initialized && !isLoading;

    // Картинки экрана отправки — заранее, но только после старта: сеть и
    // главный поток в первую очередь у самого приложения.
    useFlowShowcasePreload(isReady);

    /*
     * Экран загрузки ровно один — SSR boot-прелоадер из корневого layout.
     * Он же ждёт данные: гасим его не по факту гидратации, а по готовности
     * приложения. Раньше здесь стоял собственный LoadingScreen с другим
     * знаком (/logo/logo.svg), и на стыке было видно подмену прелоадера.
     *
     * Общая клиентская шапка (EntityHeader) стоит НАД роут-слотом: переходы
     * список ↔ дело меняют только содержимое ниже, шапка не пересоздаётся.
     * В не-самоподгоняемых встройках каркас на высоту фрейма: шапка
     * закреплена, скроллится только контент под ней.
     */
    return (
        <AppFrame selfSized={isSelfSized} framed={isTight}>
            {/* Фон-призрак схем «с пасхалками» (только в «Звонках»). */}
            <ThemeBackdrop compact={isTight} selfSized={isSelfSized} />
            <BootPreloaderGate ready={isReady} />
            {/* Реинициализация ПОСЛЕ первого старта (кнопка ⟳ и любые
                будущие reloadApp): boot-прелоадер уже удалён из DOM, гасить
                гейту нечего — без этого экрана менеджер видел ГОЛЫЙ фон на
                все секунды переинициализации (todo3108). Первый старт он не
                трогает: isMounted ещё false, SSR-прелоадер на месте. */}
            {!isReady && isMounted && <PreloaderScreen variant="brand" />}
            {isReady ? (
                noFrameUser ? (
                    // Битрикс не отдал пользователя: чужим именем не работаем.
                    <NoFrameUserScreen />
                ) : guard ? (
                    // Гвард вместо приложения: чужая задача / битые привязки.
                    <AppGuardScreen guard={guard} />
                ) : (
                    <>
                        <EntityHeader />
                        <div
                            id={APP_SCROLL_CONTAINER_ID}
                            className={cn(
                                // scrollbar-gutter: место под скроллбар
                                // зарезервировано всегда — сворачивание
                                // раздутой карточки (дубли под планом) не
                                // дёргает весь экран исчезающим скроллом.
                                // Не поддерживается (старый Safari) или
                                // overlay-скролл — свойство просто no-op,
                                // фолбэк не нужен; постоянный overflow-y:
                                // scroll рисовал бы пустой жёлоб хуже.
                                // Только в каркасном режиме: в self-sized
                                // (fitWindow) контейнер не скроллится вовсе.
                                !isSelfSized &&
                                    'min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]',
                            )}
                        >
                            {children}
                        </div>
                    </>
                )
            ) : null}
        </AppFrame>
    );
};

export default App;
