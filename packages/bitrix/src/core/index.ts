// export * from './bitrix-core.module';
export * from './domain';

export * from './base/bitrix-base-api';
export * from './base/bitrix-call-observer';
export * from './base/bitrix-server-mode';
export * from './lib/batch-result.util';
export * from './lib/exclusive-batch.util';
export * from './lib/portal-url.util';
export * from './lib/small-frame.util';
// Выравнивание вкладки карточки: наружу только сессия и ключ калибровки,
// автомат и замеры остаются внутренними (см. шапку small-frame.util.ts).
export { smallFrameCalibrationKey } from './lib/small-frame-align.util';
export { createSmallFrameSession } from './lib/small-frame-session';
export type {
    SmallFramePort,
    SmallFrameSession,
    SmallFrameSessionOptions,
    SmallFrameSessionState,
} from './lib/small-frame-session';

// export * from './domain/consts/bitrix-api.enum';
// export * from './domain/consts/bitrix-entities.enum';
export * from './dto/bx-frame-auth';
export * from './dto/bx-init-options';
export * from './dto/bx-selected-user';
export * from './lib/frame-auth.util';
