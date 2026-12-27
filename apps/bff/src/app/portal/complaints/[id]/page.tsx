import ComplaintsChatInput from "@/app/_components/portal/complaints/ComplaintsChatInput";
import ComplaintsDetails from "@/app/_components/portal/complaints/ComplaintsDetails";


export default async function DetailsComplaints({params}: {params: Promise<{id: string}>}) {
    const {id} = await params;

    return(
        <div className="flex flex-col gap-4 p-4 relative">
            <ComplaintsDetails id={id}/>
            <div className="fixed w-full flex items-center justify-center lg:bottom-3 bottom-25 lg:pr-30 pr-0 left-1/2 -translate-x-1/2">
                <ComplaintsChatInput id={id} />
            </div>
        </div>
    )
}
