'use client';

import { cn } from '@workspace/ui/lib/utils';
import { DATA_IMPORT_TEXT, type DataImportRowIssue } from '@/modules/entities/data-import';
import { CollapsibleList } from '../common/CollapsibleList';

const T = DATA_IMPORT_TEXT.preview;

/** Замечания по строкам: номер строки файла и текст; ошибки — красным. */
export const PreviewIssues = ({ issues }: { issues: readonly DataImportRowIssue[] }) => (
    <div className="space-y-1">
        <h4 className="text-sm font-medium">
            {T.issues}
            {issues.length > 0 && (
                <span className="ml-1 text-xs font-normal text-muted-foreground tabular-nums">
                    {issues.length.toLocaleString('ru-RU')}
                </span>
            )}
        </h4>
        {issues.length === 0 ? (
            <p className="text-xs text-muted-foreground">{T.issuesNone}</p>
        ) : (
            <CollapsibleList
                items={issues}
                render={(issue, index) => (
                    <li key={`${issue.rowNumber}-${index}`} className="flex gap-2 text-xs">
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                            {T.issueRow} {issue.rowNumber}
                        </span>
                        <span className={cn(issue.level === 'error' ? 'text-destructive' : 'text-warning')}>
                            {issue.message}
                            <span className="ml-1 text-muted-foreground">
                                ({issue.level === 'error' ? T.issueError : T.issueWarning})
                            </span>
                        </span>
                    </li>
                )}
            />
        )}
    </div>
);
