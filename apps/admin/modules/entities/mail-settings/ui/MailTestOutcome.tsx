import type { MailTestResult } from '../model';

/** Итог тестового письма и строки подробностей. */
export const MailTestOutcome = ({ result }: { result: MailTestResult }) => (
    <div className="mt-2 space-y-1">
        <p className={result.ok ? 'text-sm' : 'text-sm text-destructive'}>{result.message}</p>
        {result.details.length > 0 && (
            <ul className="space-y-0.5 rounded-md bg-muted/50 p-2 text-xs">
                {result.details.map((line, index) => (
                    <li key={`${index}-${line}`} className="font-mono">
                        {line}
                    </li>
                ))}
            </ul>
        )}
    </div>
);
