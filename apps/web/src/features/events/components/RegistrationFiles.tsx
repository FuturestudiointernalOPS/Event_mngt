import { useRef, useState } from 'react';
import { CAPABILITY_KEYS, IMPORT_BATCH_SIZE, type ImportOutcome, type PublicRegistrationField } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { Button } from '@/components/ui/button';
import { downloadCsv, toCsv } from '@/lib/csv';
import { errorMessage } from '@/lib/errors';
import { readTable, TABLE_ACCEPT } from '@/lib/read-table';
import { eventAdminApi } from '@/services/event-admin.api';
import type { Target } from '../import-columns';
import { openImport, type ImportFile, type ImportLine } from '../registration-import';
import { fullName, questionColumns } from '../registration-table';
import { ImportPreview } from './ImportPreview';

interface Props {
  slug: string;
  eventId: string;
  fileName: string;
  fields: PublicRegistrationField[];
  filters: { search?: string };
  can: (capability: string) => boolean;
  onImported: () => void;
}

const MAX_LINES = 2000;

/** Upload a list of people (CSV or Excel), or download the registrations shown, as CSV. */
export function RegistrationFiles({ slug, eventId, fileName, fields, filters, can, onImported }: Props): JSX.Element {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sendBadges, setSendBadges] = useState(false);
  const [opened, setOpened] = useState<(ImportFile & { targets: Target[] }) | null>(null);

  async function download(): Promise<void> {
    setBusy(t('reg.files.preparing'));
    setNotice(null);
    try {
      const rows = [];
      for (let page = 1; ; page += 1) {
        const batch = await eventAdminApi.registrations(slug, eventId, { ...filters, page, pageSize: 100 });
        rows.push(...batch.items);
        if (batch.items.length === 0 || rows.length >= batch.total) break;
      }
      const questions = questionColumns(fields);
      const header = [t('reg.col.reference'), 'Name', 'Email', 'Phone', ...questions.map((column) => column.label), t('reg.col.date')];
      downloadCsv(`${fileName}.csv`, toCsv([header, ...rows.map((row) => [
        row.reference, fullName(row), row.person.email, row.person.phone ?? '',
        ...questions.map((column) => column.value(row)), row.submittedAt,
      ])]));
    } catch (error) {
      setNotice(errorMessage(error, t('common.error')));
    } finally {
      setBusy(null);
    }
  }

  /** Reads and analyses the file; nothing is saved until the preview is confirmed. */
  async function open(file: File): Promise<void> {
    setNotice(null);
    setOpened(null);
    setBusy(t('reg.files.reading'));
    try {
      const next = openImport(await readTable(file), fields);
      if (next.body.length === 0) setNotice(t('reg.files.nothing'));
      else if (next.body.length > MAX_LINES) setNotice(t('reg.files.tooLong', { count: MAX_LINES }));
      else setOpened(next);
    } catch (error) {
      const tooBig = error instanceof Error && error.message === 'file_too_big';
      setNotice(t(tooBig ? 'reg.files.tooBig' : 'reg.files.unreadable'));
    } finally {
      setBusy(null);
    }
  }

  async function send(lines: ImportLine[]): Promise<void> {
    setNotice(null);
    const rows = lines.flatMap((line) => (line.row ? [line.row] : []));
    const skipped = lines.filter((line) => !line.row).map((line) => line.number);
    const outcomes: ImportOutcome[] = [];
    try {
      for (let at = 0; at < rows.length; at += IMPORT_BATCH_SIZE) {
        setBusy(t('reg.files.progress', { done: at, total: rows.length }));
        outcomes.push(...(await eventAdminApi.importRegistrations(slug, eventId, { rows: rows.slice(at, at + IMPORT_BATCH_SIZE), sendBadges })));
      }
      setOpened(null);
    } catch (error) {
      setNotice(errorMessage(error, t('common.error')));
      return;
    } finally {
      setBusy(null);
      onImported();
    }
    const count = (status: ImportOutcome['status']): number => outcomes.filter((outcome) => outcome.status === status).length;
    const refused = outcomes.find((outcome) => outcome.status === 'REJECTED');
    const summary = t('reg.files.result', { created: count('CREATED'), duplicates: count('DUPLICATE'), rejected: count('REJECTED') + skipped.length });
    setNotice([summary, skipped.length > 0 ? t('reg.files.skipped', { lines: skipped.slice(0, 10).join(', ') }) : '', refused ? `${refused.email}: ${refused.message ?? ''}` : ''].filter(Boolean).join(' '));
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {can(CAPABILITY_KEYS.registrationsImport) ? (
        <>
          <input
            ref={input}
            type="file"
            accept={TABLE_ACCEPT}
            className="sr-only"
            aria-label={t('reg.files.upload')}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void open(file);
            }}
          />
          <Button variant="outline" disabled={busy !== null} onClick={() => input.current?.click()}>{t('reg.files.upload')}</Button>
        </>
      ) : null}
      {can(CAPABILITY_KEYS.reportsExport) ? (
        <Button disabled={busy !== null} onClick={() => void download()}>{t('reg.files.download')}</Button>
      ) : null}
      {busy || notice ? <p role="status" className="w-full text-sm text-muted">{busy ?? notice}</p> : null}
      {opened ? (
        <ImportPreview
          file={opened}
          targets={opened.targets}
          fields={fields}
          sendBadges={sendBadges}
          busy={busy !== null}
          onTargets={(targets) => setOpened({ ...opened, targets })}
          onSendBadges={setSendBadges}
          onImport={(lines) => void send(lines)}
          onCancel={() => setOpened(null)}
        />
      ) : null}
    </div>
  );
}
