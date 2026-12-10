import { motion } from "motion/react";
import { itemVariants } from "../animation-variants";
import { CalendarDays, FingerprintPattern, Mail, Phone, TextInitial, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { faNum, toPersianNumber } from "@/app/util";
import { CurrentUserResponseDto } from "@zaminnegar/api-client";

const map = new Map([
  ['active', 'فعال'],
  ['inactive', 'غیر فعال'],
  ['pending', 'در انتظار تایید'],
]);

export default function PortalInfoDetails({data}: {data:CurrentUserResponseDto }) {
    const router = useRouter();

    return (
    <motion.div
      animate="visible"
      role="tabpanel"
      className="mt-10 w-full grid grid-cols-12 gap-4"
    >
      {/* Area */}
      <motion.div
        variants={itemVariants}
        className="left-box col-span-4 h-full"
      >
        <div className="bg-black-fixed p-6 flex flex-col items-start w-full justify-between gap-10 h-full rounded-xl">
          <div className="flex items-center gap-2 place-self-end">
            <span className="font-normal text-md text-white">
              مساحت کل سهم مالک
            </span>
            <span className="p-2 rounded-lg bg-coal-fixed text-action-primary">
              <UserRound />
            </span>
          </div>

          <div className="w-full h-full grid grid-cols-2 gap-2 grid-rows-2">
            {/* {ownerships.length > 4 ? (
              <>
                <button className="col-span-1 col-start-1 row-start-2 cursor-pointer flex items-center justify-center p-3 rounded-xl bg-coal-fixed/70 hover:bg-coal-fixed transition duration-300">
                  <h4 dir="rtl" className="font-semibold text-action-primary">
                    مشاهده همه...
                  </h4>
                </button>
                {ownerships.slice(0, 3).map(({ parcel, sharePct }) => (
                  <button
                    onClick={() => router.push(`/parcels/${parcel.id}`)}
                    className="col-span-1 cursor-pointer flex flex-col items-end gap-1 justify-center p-3 rounded-xl bg-coal-fixed/70 hover:bg-coal-fixed transition duration-300"
                  >
                    <h4 className="font-bold text-md text-white">
                      {parcel.name}
                    </h4>
                    <div className="font-normal text-sm text-action-primary flex items-center gap-1">
                      <span>متر مربع</span>
                      {toPersianNumber(parcel.areaM2)}
                    </div>
                    <div className="font-normal text-sm flex items-center gap-1">
                      <span className="flex items-center">
                        <span className="font-semibold text-action-primary pr-0.5">
                          {faNum(sharePct)}٪{' '}
                        </span>{' '}
                        <span className="text-white">:درصد مالکیت</span>
                      </span>
                    </div>
                  </button>
                ))}
              </>
            ) : (
              ownerships.map(({ parcel, sharePct }) => (
                <button className="col-span-1 cursor-pointer flex flex-col items-end gap-1 justify-center p-3 rounded-xl bg-coal-fixed/70 hover:bg-coal-fixed transition duration-300">
                  <h4 className="font-bold text-md text-white">{parcel.name}</h4>
                  <div className="font-normal text-sm text-action-primary flex items-center gap-1">
                    <span>متر مربع</span>
                    {toPersianNumber(parcel.areaM2)}
                  </div>
                  <div className="font-normal text-sm flex items-center gap-1">
                    <span className="flex items-center">
                      <span className="font-semibold text-action-primary pr-0.5">
                        {faNum(sharePct)}٪{' '}
                      </span>{' '}
                      <span className="text-white">:درصد مالکیت</span>
                    </span>
                  </div>
                </button>
              ))
            )} */}
          </div>

          <div className="flex items-center gap-4 place-self-center">
            <span className="text-white font-normal text-lg">متر مربع</span>
            <h3 className="text-4xl text-action-primary font-bold">
              {data?.username}
            </h3>
          </div>
        </div>
      </motion.div>
      <div className="right-box col-span-8">
        <div className="flex flex-col gap-2 mb-3 text-right">
          <h2 className="font-bold text-2xl">مشخصات</h2>
          <p>اطلاعات شناسایی و محدوده من</p>
        </div>

        <div className="grid grid-cols-3 grid-rows-2 gap-4">
          <motion.div
            variants={itemVariants}
            className="col-span-3 p-4 rounded-xl bg-surface col-start-1 row-start-1 flex flex-col justify-between font-normal"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">شناسه یکتا</span>
              <TextInitial />
            </div>
            {data?.id}
            <span className="break-all text-lg"></span>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-2 p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">شماره تماس</span>
              <Phone />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              {faNum(data?.phone)}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">شماره تلفن دوم</span>
              <Phone />
            </div>

            <div className="flex items-center justify-end mt-5">
              <strong className="block font-bold text-xl">
                {faNum(data?.phone)}
              </strong>
            </div>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-3 p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">نام</span>
              <UserRound />
            </div>

            {/* <div className="flex items-center justify-between mt-5">
              <span
                aria-disabled={data.status === 'inactive'}
                aria-invalid={data.status === 'pending'}
                className="inline-flex rounded-full px-3 py-1 text-xs font-medium bg-green-500/10 text-green-600 aria-disabled:bg-red-600/10 aria-disabled:text-red-600 aria-invalid:text-action-warning aria-invalid:bg-action-warning/10"
              >
                {map.get(data.status)}
              </span>
              <strong className="block font-bold text-xl">{data.name}</strong>
            </div> */}
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 p-4 rounded-xl bg-surface row-start-3 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">تاریخ ثبت</span>
              <CalendarDays />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              {new Date(data?.username).toLocaleDateString('fa-IR')}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-2 p-4 rounded-xl bg-surface row-start-3 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">شناسه ملی</span>
              <FingerprintPattern />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              {faNum(data?.username)}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-3 p-4 rounded-xl bg-surface row-start-3 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">ایمیل</span>
              <Mail />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              {data?.email}
            </strong>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
