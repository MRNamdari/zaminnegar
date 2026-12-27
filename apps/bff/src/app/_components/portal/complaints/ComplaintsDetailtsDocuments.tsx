import { faNum } from "@/app/util";

export default function ComplaintsDetailsDocuments({
  src,
  title,
  nameSender,
  uploadedAt,
}: {
  src: string;
  title: string;
  nameSender: string;
  uploadedAt: Date | string | null;
}) {
  const uploadDate =
    uploadedAt instanceof Date
      ? uploadedAt
      : uploadedAt
        ? new Date(uploadedAt)
        : null;
  const formattedUploadDate =
    uploadDate &&
    !Number.isNaN(uploadDate.getTime())
      ? faNum(
          new Intl.DateTimeFormat('fa-IR', {
            dateStyle: 'medium',
            timeStyle: 'medium',
          }).format(uploadDate),
        )
      : 'نامشخص';

  return (
    <div className="flex flex-col gap-5 -mt-5">
      <h2 className="font-semibold text-2xl">{title}</h2>
      <img src={src} alt={title} className="rounded-xl" />
      <div className="flex items-center justify-between border-t border-border pt-5 -mb-10">
        <p>مالک: {faNum(nameSender)}</p>
        <p>{formattedUploadDate}</p>
      </div>
    </div>
  );
}
