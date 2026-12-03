import MembersTable from "@/app/_components/dashboard/members/MembersTable";
import { getServerApi } from "@/app/_lib/api.server";

export default async function ProjectMembersPage({params}:{params: Promise<{id: string}>}) {

    const {id} = await params;
    const data = await getServerApi().client.get('/project/members', {query: {projectId: id}})
    return (
        <div className="p-4 space-y-4 pb-20">
            <MembersTable data={data} projectId={id} />
        </div>
    )
}
