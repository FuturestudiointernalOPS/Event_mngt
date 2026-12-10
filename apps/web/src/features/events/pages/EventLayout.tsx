import { paths } from '@/lib/paths';
import { useQuery } from "@tanstack/react-query";
import { Navigate, Outlet, useLocation, useOutletContext, useParams } from "react-router-dom";
import { useEventId } from "../use-event-id";
import { Tabs } from '@/components/ui/Tabs';
import { LinkButton, TextLink } from '@/components/ui/button';
import { PageTransition } from "@/components/ui/PageTransition";
import type { WorkspaceOutletContext } from "@/components/layout/WorkspaceShell";
import type { EventDetail } from "@event-platform/shared";
import { useI18n } from "@/app/providers/I18nProvider";
import { PageHeader, Pill, toneForStatus } from "@/components/ui/section";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { formatDateRange } from "@/lib/date";
import { errorMessage } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";
import { useStatusLabel } from "@/lib/status";
import { eventsApi } from "@/services/events.api";

export interface EventOutletContext {
  slug: string;
  eventId: string;
  event: EventDetail;
  /** True when the signed-in member holds this capability in the workspace. */
  can: (capability: string) => boolean;
}

/** Shell of one event: title, status and a tab per enabled area of work. */
export default function EventLayout(): JSX.Element {
  const { slug = "", eventRef = "" } = useParams<{
    slug: string;
    eventRef: string;
  }>();
  const { pathname, search } = useLocation();
  const resolved = useEventId(slug, eventRef);
  const { eventId } = resolved;
  const { t, locale } = useI18n();
  const statusLabel = useStatusLabel();
  // Capabilities come from the workspace shell (`/me/capabilities`), the single source the
  // API itself enforces; the UI only hides what the API would refuse.
  const { can } = useOutletContext<WorkspaceOutletContext>();

  const eventQuery = useQuery({
    queryKey: queryKeys.event(slug, eventId),
    queryFn: () => eventsApi.detail(slug, eventId),
    enabled: Boolean(eventId),
    retry: false,
  });

  const failure = resolved.error ?? eventQuery.error;
  if (!failure && !eventQuery.data) {
    return <LoadingState label={t("common.loading")} />;
  }
  if (failure || !eventQuery.data) {
    return (
      <ErrorState
        title={t("common.error")}
        message={errorMessage(failure, t("common.error"))}
        onRetry={() => void (resolved.error ? resolved.refetch() : eventQuery.refetch())}
        retryLabel={t("common.retry")}
      />
    );
  }

  const event = eventQuery.data;
  // An old link carries the id: show the readable address instead.
  if (eventRef !== event.slug) {
    return <Navigate to={`${pathname.replace(eventRef, event.slug)}${search}`} replace />;
  }
  const has = (module: string): boolean =>
    event.enabledModules.includes(module);
  const base = paths.event(slug, event.slug);

  const tabs = [
    { to: base, label: t("event.tab.overview"), end: true, show: true },
    {
      to: `${base}/formulaire`,
      label: t("event.tab.setup"),
      show: has("registration"),
    },
    {
      to: `${base}/inscrits`,
      label: t("event.tab.registrations"),
      show: has("registration"),
    },
    {
      to: `${base}/projets`,
      label: t("event.tab.showcase"),
      show: has("showcase"),
    },
    {
      to: `${base}/rencontres`,
      label: t("event.tab.networking"),
      show: has("meetings") || has("introductions"),
    },
    { to: `${base}/visiteurs`, label: t("event.tab.visitors"), show: can("registrations.view") },
    // Outcomes page disabled for now:
    // {
    //   to: `${base}/resultats`,
    //   label: t("event.tab.outcomes"),
    //   show: can("outcomes.view"),
    // },
    // Reports page disabled for now:
    // { to: `${base}/rapports`, label: t("event.tab.reports"), show: true },
  ].filter((tab) => tab.show);

  return (
    <div className="space-y-5">
      <TextLink to={paths.events(slug)} className="text-sm">{t("site.event.allEvents")}</TextLink>
      <PageHeader
        title={event.name}
        badge={
          <Pill tone={toneForStatus(event.status)}>
            {statusLabel(event.status)}
          </Pill>
        }
        subtitle={
          <span className="tnum">
            {formatDateRange(
              event.startsAt,
              event.endsAt,
              event.timeZone,
              locale,
            )}
            {event.venueName ? ` · ${event.venueName}` : ""}
          </span>
        }
        actions={
          <>
            {event.visibility !== "PRIVATE" && event.status !== "DRAFT" ? (
              <LinkButton to={paths.publicEvent(event.slug)} variant="outline">{t("event.viewPublicPage")}</LinkButton>
            ) : null}
            {has("checkin") && can("check_in.operate") ? (
              <LinkButton to={paths.scanner(slug, event.slug)}>{t("checkin.openScanner")}</LinkButton>
            ) : null}
          </>
        }
      />

      <Tabs ariaLabel={event.name} items={tabs.map((tab) => ({ key: tab.to, label: tab.label, to: tab.to, end: tab.end }))} />

      <PageTransition>
        <Outlet
          context={
            {
              slug,
              eventId,
              event,
              can,
            } satisfies EventOutletContext
          }
        />
      </PageTransition>
    </div>
  );
}
