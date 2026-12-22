'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { VendorSettingsHelper } from '../api/vendor-settings-helper';
import {
    VENDOR_SETTINGS_TEXT,
    type VendorSettingKey,
    type VendorTelegramBotKey,
} from '../../model';

const helper = new VendorSettingsHelper();
export const VENDOR_SETTINGS_KEY = ['vendor-settings'] as const;
/** Чек-лист «Поставщики AI» зависит от прокси и ключей — после сохранения устаревает. */
const PROVIDERS_READINESS_KEY = ['portal-ai-providers-readiness'] as const;
/** «Кто есть кто» среди Telegram-ботов — устаревает после сохранения токена. */
export const VENDOR_TELEGRAM_BOTS_KEY = ['vendor-settings', 'telegram-bots'] as const;

/** Настройки приложения по группам. */
export const useVendorSettings = () =>
    useQuery({
        queryKey: VENDOR_SETTINGS_KEY,
        queryFn: () => helper.list(),
        staleTime: 30_000,
    });

/** Какой бот стоит в каждом токене: бэк спрашивает Telegram, поэтому не чаще раза в минуту. */
export const useVendorTelegramBots = () =>
    useQuery({
        queryKey: VENDOR_TELEGRAM_BOTS_KEY,
        queryFn: () => helper.telegramBots(),
        staleTime: 60_000,
    });

/** Тестовое сообщение через бота; итог — в ответе (ok и что случилось). */
export const useTestTelegramBot = () =>
    useMutation({
        mutationFn: (key: VendorTelegramBotKey) => helper.testTelegramBot(key),
        onError: (error) =>
            toast.error('Проверка не выполнена', {
                description: getApiErrorMessage(error),
            }),
    });

/**
 * Проверка сервера ссылок на оплату. Сбой сервера приходит в отчёте (200),
 * ошибка мутации — только сбой самого запроса; её показывает блок проверки.
 */
export const useCheckAprilConnect = () =>
    useMutation({
        mutationFn: () => helper.checkAprilConnect(),
    });

/** Сохранить одну настройку (пусто/null — снять, маска — оставить секрет). */
export const useSaveVendorSetting = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (vars: { key: VendorSettingKey; value: string | null }) =>
            helper.save(vars.key, vars.value),
        onSuccess: () => {
            toast.success(VENDOR_SETTINGS_TEXT.saved);
            void qc.invalidateQueries({ queryKey: VENDOR_SETTINGS_KEY });
            void qc.invalidateQueries({ queryKey: PROVIDERS_READINESS_KEY });
        },
        onError: (error) =>
            toast.error(VENDOR_SETTINGS_TEXT.saveError, {
                description: getApiErrorMessage(error),
            }),
    });
};
