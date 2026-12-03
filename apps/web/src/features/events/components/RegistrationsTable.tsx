import { Fragment, type ReactNode } from 'react';
import type { PublicRegistrationField, RegistrationSummary } from '@event-platform/shared';
import { useI18n } from '@/app/providers/I18nProvider';
import { fullName, questionColumns } from '../registration-table';

interface Props {
  rows: RegistrationSummary[];
  fields: PublicRegistrationField[];
  openId: string | null;
  onToggle: (id: string) => void;
  actions: (row: RegistrationSummary) => ReactNode;
  /** What unfolds under the open row. */
  detail: (row: RegistrationSummary) => ReactNode;
}

const CELL = 'whitespace-nowrap px-3 py-3 align-middle';

/** Every registration on one line, with one column per question; scrolls sideways when wide. */
export function RegistrationsTable({ rows, fields, openId, onToggle, actions, detail }: Props): JSX.Element {
  const { t, locale } = useI18n();
  const questions = questionColumns(fields);
  const titles = [
    t('reg.col.name'), t('reg.col.email'), t('reg.col.phone'), ...questions.map((column) => column.label),
    t('reg.col.reference'), t('reg.col.date'),
  ];

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
            {titles.map((title, index) => <th key={`${title}-${index}`} scope="col" className={CELL}>{title}</th>)}
            <th scope="col" className={CELL}><span className="sr-only">{t('reg.col.actions')}</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <Fragment key={row.id}>
              <tr className="border-b border-line">
                <td className={CELL}>
                  <button type="button" aria-expanded={openId === row.id} className="font-medium text-brand-link underline-offset-2 hover:underline" onClick={() => onToggle(row.id)}>
                    {fullName(row)}
                  </button>
                </td>
                <td className={CELL}>{row.person.email}</td>
                <td className={`tnum ${CELL}`}>{row.person.phone ?? '—'}</td>
                {questions.map((column, index) => <td key={index} className={`max-w-56 truncate ${CELL}`}>{column.value(row) || '—'}</td>)}
                <td className={`tnum ${CELL}`}>{row.reference}</td>
                <td className={`tnum ${CELL}`}>{new Date(row.submittedAt).toLocaleDateString(locale)}</td>
                <td className={CELL}><span className="flex justify-end gap-2">{actions(row)}</span></td>
              </tr>
              {openId === row.id ? (
                <tr><td colSpan={titles.length + 1} className="px-3 pb-3">{detail(row)}</td></tr>
              ) : null}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
