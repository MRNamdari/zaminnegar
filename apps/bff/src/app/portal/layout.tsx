import { Suspense } from 'react';
import AuthenticatedPortal from '../_components/AuthenticatedPortal';

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<SkeletonPortal />}>
      <AuthenticatedPortal>{children}</AuthenticatedPortal>
    </Suspense>
  );
}

function SkeletonPortal() {
  return (
    <div className="max-h-svh h-full grid grid-rows-[auto_1fr] grid-cols-12">
      <div className="col-span-12">
        <header className="grid grid-cols-3 items-center border-b border-border p-4"></header>
      </div>
      <main className="col-span-11 h-full overflow-y-auto"></main>
      <aside className="w-full border-s border-border"></aside>
    </div>
  );
}
