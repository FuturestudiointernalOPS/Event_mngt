import { TextLink } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { paths } from '@/lib/paths';
import { useSessionStore } from '@/stores/session.store';

/** The door view has no navigation: this is the way to the account's other organisations. */
export function OtherWorkspaces({ slug, className }: { slug: string; className?: string }): JSX.Element {
  const memberships = useSessionStore((state) => state.memberships);

  return (
    <>
      {memberships.filter((seat) => seat.organizationSlug !== slug).map((seat) => (
        <TextLink key={seat.organizationId} to={paths.workspace(seat.organizationSlug)} className={cn('text-sm', className)}>
          {seat.organizationName}
        </TextLink>
      ))}
    </>
  );
}
