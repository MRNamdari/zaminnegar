import MembersTable from "@/app/_components/dashboard/members/MembersTable";
import { getServerApi } from "@/app/_lib/api.server";
import { requireAuth } from "@/app/_lib/auth/auth";
import { dashboardTableSearchParamsCache } from "@/app/_lib/dashboard-table-search-params";
import { requirePermission } from "@/app/features/auth/require-permission";
import { Action, Resource } from "@zaminnegar/api/permissions";
import { Metadata } from "next";

export const metadata:Metadata  = {
  title: 'لیست اعضا'
}

export default async function ProjectMembersPage({
    params,
    searchParams,
}: PageProps<'/dashboard/projects/[id]/members'>) {
    const [{id}, tableParams] = await Promise.all([
        params,
        dashboardTableSearchParamsCache.parse(searchParams),
    ]);
    const data = await getServerApi().client.get('/project/members', {query: {projectId: id}})

    const currentUser = await requireAuth();
    const permissions = {
        create: await requirePermission(currentUser, Resource.member, Action.invite),
        update: await requirePermission(currentUser, Resource.member, Action.update),
        delete: await requirePermission(currentUser, Resource.member, Action.delete),
        roleRead: await requirePermission(currentUser, Resource.role, Action.read),
    }

    return (
        <div className="p-4 space-y-4 pb-20">
            <MembersTable
                data={data}
                {...tableParams}
                projectId={id}
                currentUserId={currentUser.id}
                permission={permissions}
            />
        </div>
    )
}
