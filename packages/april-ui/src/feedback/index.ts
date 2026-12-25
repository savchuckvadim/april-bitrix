export { Spinner } from './Spinner';
export type { SpinnerProps, SpinnerSize } from './Spinner';

export { FieldErrorHint } from './FieldErrorHint';
export type { FieldErrorHintProps } from './FieldErrorHint';

// Микро-прелоадеры одного элемента (pbx-поля, микро-кнопки, бэйджи)
export { MicroSkeleton } from './Micro/MicroSkeleton';
export type { MicroSkeletonProps } from './Micro/MicroSkeleton';
export { MicroSpinner } from './Micro/MicroSpinner';
export type { MicroSpinnerProps } from './Micro/MicroSpinner';

export {
    BootPreloader,
    BOOT_PRELOADER_ID,
    BOOT_PRELOADER_HIDE_CLASS,
} from './BootPreloader';
export type { BootPreloaderProps } from './BootPreloader';
export { APRIL_BOOT_LOGO_SVG } from './boot-logo';
export { BootPreloaderGate } from './BootPreloaderGate';
export type { BootPreloaderGateProps } from './BootPreloaderGate';

export { ProcessingScreen } from './Processing/ProcessingScreen';
export type { ProcessingScreenProps } from './Processing/ProcessingScreen';
export { ProcessingHero } from './Processing/ProcessingHero';
export type { ProcessingHeroProps } from './Processing/ProcessingHero';
export { GradientCountdown } from './Processing/GradientCountdown';
export type { GradientCountdownProps } from './Processing/GradientCountdown';
export * from './Processing/processing-fx';
export { preloadProcessingAssets } from './Processing/processing-preload';

// Пустое состояние: «пусто», «нет доступа», «скоро будет»
export { EmptyState } from './EmptyState';
export type { EmptyStateLayout, EmptyStateProps } from './EmptyState';

// Связь с бэкендом: ожидание, повтор чтений и плашка «связь восстанавливается»
export * from './connection';
