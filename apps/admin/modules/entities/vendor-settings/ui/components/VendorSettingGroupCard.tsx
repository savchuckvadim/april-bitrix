'use client';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@workspace/ui/components/card';
import {
    APRIL_CONNECT_GROUP,
    TELEGRAM_BOTS_GROUP,
    type VendorSettingGroup,
} from '../../model';
import { AprilConnectCheck } from './april-connect/AprilConnectCheck';
import { TelegramBotsOverview } from './TelegramBotsOverview';
import { VendorSettingField } from './VendorSettingField';

interface VendorSettingGroupCardProps {
    group: VendorSettingGroup;
    secretMask: string;
}

/**
 * Группа настроек: заголовок, зачем она нужна и её поля. У ботов и у сервера
 * оплат над полями — живая проверка того, что сейчас стоит в настройках.
 */
export function VendorSettingGroupCard({ group, secretMask }: VendorSettingGroupCardProps) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>{group.title}</CardTitle>
                <CardDescription>{group.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {group.group === TELEGRAM_BOTS_GROUP && <TelegramBotsOverview />}
                {group.group === APRIL_CONNECT_GROUP && <AprilConnectCheck />}
                {group.items.map((item) => (
                    <VendorSettingField key={item.key} setting={item} secretMask={secretMask} />
                ))}
            </CardContent>
        </Card>
    );
}
