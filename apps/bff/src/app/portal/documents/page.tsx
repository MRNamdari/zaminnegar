import PortalNavigation from "@/app/_components/portal/PortalNavigation";
import PortalUploadDocuments from "@/app/_components/portal/PortalUploadDocuments";

export default function Page() {
  return (
    <div className="p-3 w-full">
      <div className="p-5 bg-background w-full h-full rounded-xl">
        <PortalNavigation />
        <PortalUploadDocuments />
      </div>
    </div>
  );
}
