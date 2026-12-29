'use client';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@workspace/ui/components/card';
import { Badge } from '@workspace/ui/components/badge';
import { ShieldAlert, RefreshCw, Ban } from 'lucide-react';
import type { ReactNode } from 'react';
import {
    PRIVACY_PAGE_URL,
    SUPPORT_EMAIL,
    SUPPORT_PAGE_URL,
} from '../consts/support.const';

/** Общая обёртка статус-экранов кабинета */
const Screen = ({
    icon,
    title,
    description,
    domain,
    children,
}: {
    icon: ReactNode;
    title: string;
    description: string;
    domain?: string;
    children?: ReactNode;
}) => (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <Card className="w-full max-w-lg">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    {icon}
                    {title}
                </CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                {domain && (
                    <Badge variant="outline">
                        <span className="mr-2 inline-block h-2 w-2 rounded-full bg-success" />
                        {domain}
                    </Badge>
                )}
                {children}
            </CardContent>
        </Card>
    </div>
);

/*
 * Экран состояния pending живёт не здесь: ожидание кода показывается
 * блоком внутри ConnectScreen, чтобы поле ввода кода оставалось на виду.
 *
 * ФОРМУЛИРОВКИ (общее правило для всех экранов ниже): приложение подаётся
 * в Маркет как клиентский интерфейс внешнего сервиса. Тексты описывают
 * ОТСУТСТВИЕ подключения к внешней инфраструктуре, а не «выключенный
 * функционал» — правило Маркета «функционал не должен включаться/
 * выключаться по условиям» (docs: ai/marketplace/publication/00-README.md,
 * раздел «Позиционирование»).
 */

/**
 * Доступ к внешнему сервису не предоставлен: договор не действует ЛИБО
 * право на подключение не подтверждено (заявитель не является партнёром).
 * По решению владельца (2026-07-21) с этого экрана нельзя ни ввести код,
 * ни подать заявку (бэк тоже отвечает 403) — только контакты и политика
 * конфиденциальности (п. 5.6/6.6: возможность подачи заявки может быть
 * ограничена Оператором).
 */
export const BlockedScreen = ({ domain }: { domain?: string }) => (
    <Screen
        icon={<Ban className="h-5 w-5 text-destructive" />}
        title="Доступ к сервису не предоставлен"
        description="Подключение портала к внешнему сервису April не действует"
        domain={domain}
    >
        <p className="text-sm text-muted-foreground">
            Подключение к сервису April предоставляется организациям,
            сотрудничающим с нами по договору на настройку и сопровождение. Если
            вы считаете, что доступ ограничен по ошибке, или хотите обсудить
            подключение — свяжитесь с нами: {SUPPORT_EMAIL}.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
            <a
                href={SUPPORT_PAGE_URL}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium text-primary hover:underline"
            >
                Контакты и поддержка ↗
            </a>
            <a
                href={PRIVACY_PAGE_URL}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium text-primary hover:underline"
            >
                Политика конфиденциальности ↗
            </a>
        </div>
    </Screen>
);

/** Открытие не прошло верификацию / нет сессии */
export const UnauthorizedScreen = () => (
    <Screen
        icon={<ShieldAlert className="h-5 w-5 text-destructive" />}
        title="Не удалось подтвердить доступ"
        description="Страница открыта вне Битрикс24 или сессия не выдана"
    >
        <p className="text-sm text-muted-foreground">
            Откройте приложение April из левого меню вашего портала Битрикс24.
        </p>
    </Screen>
);

/** Сессия истекла (401 от API) */
export const SessionExpiredScreen = () => (
    <Screen
        icon={<RefreshCw className="h-5 w-5 text-warning" />}
        title="Сессия истекла"
        description="Кабинет был открыт слишком долго"
    >
        <p className="text-sm text-muted-foreground">
            Откройте приложение April из меню Битрикс24 ещё раз — доступ
            выдаётся заново при каждом открытии.
        </p>
    </Screen>
);

/** Спиннер начальной загрузки */
export const LoadingScreen = () => (
    <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Загружаем кабинет…</p>
    </div>
);
