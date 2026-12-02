import MembersTable from "@/app/_components/dashboard/members/MembersTable";
import { getServerApi } from "@/app/_lib/api.server";
import { Plus } from "lucide-react";

export default async function ProjectMembersPage({params}:{params: Promise<{id: string}>}) {

    const {id} = await params;
    const data = await getServerApi().client.get('/project/members', {query: {projectId: id}})
    return (
        <div className="p-4 space-y-4 pb-20">
            <MembersTable data={data} />

        <button
            type="button"
            title="افزودن عضو"

            className="cursor-pointer p-4 rounded-full bg-action-primary fixed left-4 bottom-15 shadow-lg shadow-action-primary-hover/20"
        >
            <Plus className="text-black-fixed" />
      </button>
        </div>
    )
}
