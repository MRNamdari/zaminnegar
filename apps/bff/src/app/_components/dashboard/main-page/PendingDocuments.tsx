import { ArrowLeft, FileText, RotateCwFadingClock } from 'lucide-react';

interface Document {
  title: string;
  description: string;
}

const mockData: Document[] = [
  { title: 'P-001', description: 'لورم ایپسوم متن ساختگی' },
  { title: 'P-002', description: 'لورم ایپسوم متن ساختگی' },
  { title: 'P-003', description: 'لورم ایپسوم متن ساختگی' },
  { title: 'P-004', description: 'لورم ایپسوم متن ساختگی' },
  { title: 'P-005', description: 'لورم ایپسوم متن ساختگی' },
];

export function PendingDocuments() {
  return (
    <div className="w-full h-full flex flex-col min-h-0">
      <h2 className="text-xl font-semibold mr-2 flex flex-row-reverse gap-2">
        <RotateCwFadingClock /> اسناد درانتظار بررسی
      </h2>
      <div className="flex flex-col items-end gap-2 mt-5 flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-2">
        {mockData.map((document) => (
          <div key={document.title} className="flex flex-row-reverse items-center justify-between rounded-2xl bg-surface p-3 w-full cursor-pointer transition duration-300 hover:scale-101">
            <div className="flex items-center flex-row-reverse gap-4">
              <div className="w-14 h-14 bg-black flex items-center justify-center rounded-full">
                <FileText className="stroke-action-primary" />
              </div>
              <div className="flex flex-col gap-1.5">
                <h3 className="font-semibold text-sm">{document.title}</h3>
                <p className="text-ellipsis overflow-hidden text-sm font-normal text-zinc-500">
                  {document.description}
                </p>
              </div>
            </div>
            <ArrowLeft />
          </div>
        ))}
      </div>
    </div>
  );
}
