import { NextRequest, NextResponse } from 'next/server';
import { logServer } from '@/app/lib/logs/logServer';

// Журнал пишется в файл — на edge-рантайме его нет.
export const runtime = 'nodejs';

const CONTEXT = 'Отчёт отдела сервиса';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        logServer(
            body.level || 'info',
            CONTEXT,
            `Сообщение из браузера: ${JSON.stringify(body)}`,
            body.domain || 'domain',
            body.userId || 'userId',
        );
        return NextResponse.json({ success: true });
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        logServer(
            'error',
            CONTEXT,
            `Сообщение из браузера не разобрано: ${message}`,
            'domain',
            'userId',
        );
        return NextResponse.json(
            { error: 'Internal Server Error' },
            { status: 500 },
        );
    }
}
