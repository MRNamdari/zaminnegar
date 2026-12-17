import ChartCompaints from '../_components/dashboard/main-page/ChartCompaints';
import { Complaints } from '../_components/dashboard/main-page/Complaints';
import { Doghnut } from '../_components/dashboard/main-page/Doghnut';
import { History } from '../_components/dashboard/main-page/History';
import { PendingDocuments } from '../_components/dashboard/main-page/PendingDocuments';
import { ProjectInformation } from '../_components/dashboard/main-page/ProjectInformation';

export default function DashboardPage() {
  return (
    <main className="grid w-full h-full grid-cols-12 grid-rows-2 gap-6 p-6">
      <div className="col-span-4 rounded-3xl bg-background p-6">
        <ProjectInformation />
      </div>
      <div className="col-span-8 rounded-3xl h-full bg-background p-6 text-right">
        <div className="flex items-center h-full flex-row-reverse">
          <Doghnut />
          <PendingDocuments />
        </div>
      </div>
      <div className="col-span-8 rounded-3xl bg-background p-6">
        <div className="grid grid-cols-5 gap-4 items-center h-full">
          <ChartCompaints/>
          <Complaints />
        </div>
      </div>
      <div className="col-span-4 rounded-3xl bg-background p-6">
        <History />
      </div>
    </main>
  );
}
