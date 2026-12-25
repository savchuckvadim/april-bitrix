'use client';

import { Badge } from '@workspace/ui/components/badge';
import { Button } from '@workspace/ui/components/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@workspace/ui/components/card';
import { useWebhookCheck } from '../../lib/hooks';
import {
    WEBHOOK_LEGACY_TITLE,
    WEBHOOK_STATUS_TITLE,
    webhookOwnerText,
    webhookTone,
    type WebhookTone,
} from '../../lib/view/webhook-check.view';

const TONE_VARIANT: Record<WebhookTone, 'default' | 'secondary' | 'destructive'> = {
    ok: 'default',
    warn: 'secondary',
    fail: 'destructive',
};

/**
 * Проверка вебхука портала (nestKey): принимает ли его Битрикс24, чей он и
 * совпадает ли с ключом из Laravel. Ничего не меняет.
 */
export function WebhookCheckCard({ portalId }: { portalId: number }) {
    const check = useWebhookCheck(portalId);
    const result = check.data;
    const owner = result ? webhookOwnerText(result) : null;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Вебхук Битрикс24</CardTitle>
                <CardDescription>
                    April ходит в Битрикс24 вебхуком, сохранённым у портала; если его
                    нет — старым ключом портала. Проверка делает пробный запрос и ничего
                    не меняет.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                <Button size="sm" onClick={() => check.mutate()} disabled={check.isPending}>
                    {check.isPending ? 'Проверяем…' : 'Проверить вебхук'}
                </Button>
                {result && (
                    <div className="space-y-1 text-sm">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={TONE_VARIANT[webhookTone(result)]}>
                                {WEBHOOK_STATUS_TITLE[result.status]}
                            </Badge>
                            {result.masked && (
                                <span className="font-mono text-xs text-muted-foreground">
                                    {result.masked}
                                </span>
                            )}
                        </div>
                        <p>{result.message}</p>
                        {owner && <p className="text-muted-foreground">Чей вебхук: {owner}</p>}
                        <p className="text-muted-foreground">
                            {WEBHOOK_LEGACY_TITLE[result.legacy]}
                        </p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
