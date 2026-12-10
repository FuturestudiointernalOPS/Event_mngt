import type { PublicRegistrationField } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/Select';
import { otherQuestions, type Target } from '../import-columns';
import { readLines, type ImportFile, type ImportLine } from '../registration-import';

interface Props {
  file: ImportFile;
  targets: Target[];
  fields: PublicRegistrationField[];
  sendBadges: boolean;
  busy: boolean;
  onTargets: (targets: Target[]) => void;
  onSendBadges: (value: boolean) => void;
  onImport: (lines: ImportLine[]) => void;
  onCancel: () => void;
}

const SHOWN = 100;
const CELL = 'whitespace-nowrap px-3 py-2';

/** What was understood from the file, to be corrected and confirmed before anything is saved. */
export function ImportPreview({ file, targets, fields, sendBadges, busy, onTargets, onSendBadges, onImport, onCancel }: Props): JSX.Element {
  const { t } = useI18n();
  const lines = readLines(file, targets, fields);
  const ready = lines.filter((line) => line.row !== null).length;
  const others = otherQuestions(fields);
  const questions = others.filter((field) => targets.includes(`q:${field.key}`));
  const options: Array<[Target, string]> = [
    ['ignore', t('reg.import.ignore')], ['full', t('reg.import.full')], ['first', t('reg.import.first')], ['last', t('reg.import.last')],
    ['email', t('reg.col.email')], ['phone', t('reg.col.phone')],
    ...others.map((field): [Target, string] => [`q:${field.key}`, field.label]),
  ];
  const hasName = targets.some((target) => target === 'full' || target === 'first' || target === 'last');
  const missing = !targets.includes('email') ? t('reg.import.needEmail') : !hasName ? t('reg.import.needName') : null;

  /** A field is fed by one column: choosing it here frees it elsewhere. */
  const assign = (column: number, next: Target): void =>
    onTargets(targets.map((target, index) => (index === column ? next : target === next && next !== 'ignore' ? 'ignore' : target)));

  return (
    <section aria-label={t('reg.import.title')} className="w-full space-y-4 rounded-brand border border-line p-4">
      <div>
        <h3 className="font-semibold">{t('reg.import.title')}</h3>
        <p className="text-sm text-muted">{t('reg.import.help')}</p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {file.titles.map((title, column) => (
          <li key={column} className="space-y-1">
            <p className="truncate text-sm font-medium">{title}</p>
            <p className="truncate text-xs text-muted">{file.body.find((line) => line[column]?.trim())?.[column] ?? '—'}</p>
            <Select aria-label={t('reg.import.columnLabel', { title })} value={targets[column]} disabled={busy} onChange={(e) => assign(column, e.target.value as Target)}>
              {options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
          </li>
        ))}
      </ul>

      <p role="status" className="text-sm font-medium">{missing ?? t('reg.import.ready', { ready, skipped: lines.length - ready })}</p>

      <div className="max-h-96 overflow-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
              {[t('reg.import.line'), t('reg.col.name'), t('reg.col.email'), t('reg.col.phone'), ...questions.map((field) => field.label), t('reg.import.check')].map((title, index) => (
                <th key={`${title}-${index}`} scope="col" className={CELL}>{title}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lines.slice(0, SHOWN).map((line) => (
              <tr key={line.number} className={`border-b border-line ${line.problem ? 'bg-danger-soft' : ''}`}>
                <td className={`tnum ${CELL}`}>{line.number}</td>
                <td className={CELL}>{line.name || '—'}</td>
                <td className={CELL}>{line.email || '—'}</td>
                <td className={`tnum ${CELL}`}>{line.phone || '—'}</td>
                {questions.map((field) => <td key={field.key} className={`max-w-56 truncate ${CELL}`}>{line.answers[field.key] ?? '—'}</td>)}
                <td className={`${CELL} ${line.problem ? 'text-danger' : 'text-muted'}`}>{t(line.problem ? `reg.import.problem.${line.problem}` : 'reg.import.ok')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {lines.length > SHOWN ? <p className="text-xs text-muted">{t('reg.import.shown', { count: SHOWN })}</p> : null}

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={sendBadges} disabled={busy} onChange={(e) => onSendBadges(e.target.checked)} />
        {t('reg.files.sendBadges')}
      </label>
      <p className="text-sm text-muted">{t(sendBadges ? 'reg.import.willMail' : 'reg.import.noMail')}</p>

      <div className="flex flex-wrap gap-3">
        <Button disabled={busy || missing !== null || ready === 0} onClick={() => onImport(lines)}>
          {t(sendBadges ? 'reg.import.confirmSend' : 'reg.import.confirm', { count: ready })}
        </Button>
        <Button variant="outline" disabled={busy} onClick={onCancel}>{t('reg.import.cancel')}</Button>
      </div>
    </section>
  );
}
