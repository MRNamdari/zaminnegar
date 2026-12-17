import { formatHistoryDate } from '@/app/util';
import { FileExclamationPoint } from 'lucide-react';

interface HistoryItem {
  id: string;
  createdAt: string;
  actorId: string | null;
  actorUsername: string | null;
  action: 'create' | 'update' | 'delete';
  tableName: string;
  recordId: string;
  projectId: string | null;
  changes: Record<
    string,
    {
      old?: unknown;
      new?: unknown;
    }
  >;
}

interface History {
  id: string;
  info: string;
  owner: string;
  action: 'create' | 'update' | 'delete';
  createdAt: string;
}
const mockData: HistoryItem[] = [
  {
    id: '0c86b8f8-e4d7-494e-ba6d-d0ed6d9b2933',
    createdAt: '2026-12-16T08:44:36.907Z',
    actorId: null,
    actorUsername: null,
    action: 'update',
    tableName: 'permissions',
    recordId: 'document:review:any',
    projectId: null,
    changes: {
      action: { new: 'review' },
      target: { new: 'any' },
      resource: { new: 'document' },
      description: { new: 'بررسی همهٔ مدارک' },
      project_assignable: { new: false },
    },
  },
  {
    id: '1c86b8f8-e4d7-494e-ba6d-d0ed6d9b2934',
    createdAt: '2026-12-16T07:30:12.000Z',
    actorId: 'user-001',
    actorUsername: 'مسعود',
    action: 'delete',
    tableName: 'projects',
    recordId: 'project-001',
    projectId: null,
    changes: {
      name: { old: 'پروژه شالیزار شمال' },
      description: { old: 'مدیریت اراضی کشاورزی' },
    },
  },
  {
    id: '2c86b8f8-e4d7-494e-ba6d-d0ed6d9b2935',
    createdAt: '2026-12-16T06:15:20.000Z',
    actorId: 'user-002',
    actorUsername: 'حسین',
    action: 'update',
    tableName: 'regions',
    recordId: 'region-001',
    projectId: 'project-001',
    changes: {
      name: {
        old: 'منطقه شمالی',
        new: 'منطقه شمالی جدید',
      },
      description: {
        old: 'محدوده اراضی شمالی',
        new: 'محدوده اراضی کشاورزی شمالی',
      },
    },
  },
  {
    id: '3c86b8f8-e4d7-494e-ba6d-d0ed6d9b2936',
    createdAt: '2026-12-15T14:22:10.000Z',
    actorId: 'user-003',
    actorUsername: 'بهمن',
    action: 'delete',
    tableName: 'blocks',
    recordId: 'block-001',
    projectId: 'project-001',
    changes: {
      name: { old: 'بلوک A-01' },
      regionId: { old: 'region-001' },
    },
  },
  {
    id: '4c86b8f8-e4d7-494e-ba6d-d0ed6d9b2937',
    createdAt: '2026-12-15T11:44:36.907Z',
    actorId: 'user-001',
    actorUsername: 'مسعود',
    action: 'create',
    tableName: 'parcels',
    recordId: 'parcel-001',
    projectId: 'project-001',
    changes: {
      name: { new: 'قطعه P-001' },
      blockId: { new: 'block-001' },
      area: { new: 2500 },
    },
  },
  {
    id: '5c86b8f8-e4d7-494e-ba6d-d0ed6d9b2938',
    createdAt: '2026-12-14T16:30:00.000Z',
    actorId: 'user-004',
    actorUsername: 'امیررضا',
    action: 'update',
    tableName: 'owners',
    recordId: 'owner-001',
    projectId: 'project-001',
    changes: {
      name: {
        old: 'غلامرضا محمدی',
        new: 'غلامرضا احمدی',
      },
      phone: {
        old: '09123456789',
        new: '09121112233',
      },
    },
  },
  {
    id: '6c86b8f8-e4d7-494e-ba6d-d0ed6d9b2939',
    createdAt: '2026-12-14T13:20:00.000Z',
    actorId: 'user-002',
    actorUsername: 'حسین',
    action: 'delete',
    tableName: 'parcels',
    recordId: 'parcel-002',
    projectId: 'project-001',
    changes: {
      name: { old: 'قطعه P-002' },
      area: { old: 1800 },
    },
  },
  {
    id: '7c86b8f8-e4d7-494e-ba6d-d0ed6d9b2940',
    createdAt: '2026-12-13T10:15:00.000Z',
    actorId: 'user-003',
    actorUsername: 'بهمن',
    action: 'create',
    tableName: 'owners',
    recordId: 'owner-002',
    projectId: 'project-001',
    changes: {
      name: { new: 'محمود رضایی' },
      nationalId: { new: '9876543210' },
      phone: { new: '09112223344' },
    },
  },
  {
    id: '8c86b8f8-e4d7-494e-ba6d-d0ed6d9b2941',
    createdAt: '2026-12-12T09:40:00.000Z',
    actorId: 'user-004',
    actorUsername: 'امیررضا',
    action: 'update',
    tableName: 'blocks',
    recordId: 'block-002',
    projectId: 'project-001',
    changes: {
      name: {
        old: 'بلوک B-02',
        new: 'بلوک B-03',
      },
      regionId: {
        old: 'region-001',
        new: 'region-002',
      },
    },
  },
  {
    id: '9c86b8f8-e4d7-494e-ba6d-d0ed6d9b2942',
    createdAt: '2026-12-10T08:20:00.000Z',
    actorId: 'user-001',
    actorUsername: 'مسعود',
    action: 'create',
    tableName: 'regions',
    recordId: 'region-003',
    projectId: 'project-001',
    changes: {
      name: { new: 'منطقه جنوبی' },
      description: { new: 'محدوده اراضی جنوبی' },
    },
  },
];

const actionLabels = {
  create: 'ایجاد',
  update: 'ویرایش',
  delete: 'حذف',
};

const tableLabels: Record<string, string> = {
  permissions: 'دسترسی',
  users: 'کاربر',
  projects: 'پروژه',
  regions: 'منطقه',
  blocks: 'بلوک',
  parcels: 'قطعه',
  owners: 'مالک',
};

const historyData: History[] = mockData.map((item) => {
  const tableName = tableLabels[item.tableName] ?? item.tableName;
  const description =
    item.changes?.description?.new ?? item.changes?.description?.old;

  return {
    id: item.id,
    owner: item.actorUsername ?? 'سیستم',
    action: item.action,
    createdAt: item.createdAt,
    info: description
      ? `${actionLabels[item.action]} ${tableName} (${description})`
      : `${actionLabels[item.action]} ${tableName} با شناسه ${item.recordId}`,
  };
});

export function Complaints() {
  return (
    <div className="w-full h-full flex flex-col min-h-0 col-span-2">
      <h2 className="text-xl font-semibold mr-2 flex flex-row-reverse gap-2">
        <FileExclamationPoint /> شکایات
      </h2>

      <div className="flex flex-col items-end gap-2.5 mt-5 flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-2">
        {historyData.map((task) => (
          <div
            key={task.id}
            className="flex flex-row-reverse w-full items-center justify-between p-2 rounded-xl bg-surface cursor-pointer transition duration-300 hover:scale-101"
          >
            <div className="flex items-center gap-4 w-full flex-row-reverse">
              <span
                className={`w-5.5 h-5.5 rounded-full ${
                  task.action === 'create'
                    ? 'bg-green-500'
                    : task.action === 'update'
                      ? 'bg-yellow-500'
                      : 'bg-red-500'
                }`}
              />

              <div className="px-2 min-h-5.5 flex items-center text-xs font-normal rounded-xl bg-black-fixed text-white">
                {task.owner}
              </div>

              <p
                dir="rtl"
                className="text-xs font-normal text-text text-ellipsis"
              >
                {task.info}
              </p>
            </div>

            <span
              dir="rtl"
              className="text-xs font-normal text-text text-nowrap"
            >
              {formatHistoryDate(task.createdAt)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
