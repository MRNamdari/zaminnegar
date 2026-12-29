import { motion } from 'motion/react';
import { itemVariants } from '../animation-variants';
import {
  CalendarDays,
  FingerprintPattern,
  Info,
  Mail,
  Phone,
  TextAlignEnd,
  TextInitial,
  UserRound,
  UserRoundPen,
  UserRoundPlus,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { faNum, toPersianNumber } from '@/app/util';
import { OwnerResponseDto, ParcelResponseDto } from '@zaminnegar/api-client';

const typeMap = new Map([
  ['owner', 'مالک'],
  ['representative', 'نماینده'],
  ['heir', 'وارث'],
]);

const statusMap = new Map([
  ['active', 'فعال'],
  ['inactive', 'غیر فعال'],
  ['pending', 'در انتظار تایید'],
]);
export default function PortalInfoDetails({
  owner,
  parcels,
}: {
  owner: OwnerResponseDto;
  parcels: ParcelResponseDto[];
}) {
  const router = useRouter();

  return (
    <motion.div
      animate="visible"
      role="tabpanel"
      className="w-full grid grid-cols-12 gap-4"
    >
      {/* Area */}
      <motion.div
        variants={itemVariants}
        className="left-box col-span-12 lg:col-span-4 h-full"
      >
        <div className="bg-black-fixed p-6 flex flex-col items-start w-full justify-between gap-10 h-full rounded-xl">
          <div className="flex items-center gap-2 place-self-end">
            <span className="font-normal text-md text-white">
              مساحت کل سهم من
            </span>
            <span className="p-2 rounded-lg bg-coal-fixed text-action-primary">
              <UserRound />
            </span>
          </div>

          <div className="w-full grid grid-cols-1 xl:grid-cols-2 gap-2 grid-rows-2">
            {parcels.map((parcel) => {
              const sharePct =
                parcel.ownerships?.find(
                  (ownership) => ownership.ownerId === owner.id,
                )?.sharePct ?? 0;
              const ownedAreaM2 = (parcel.areaM2 * sharePct) / 100;

              return (
                <motion.button
                  key={parcel.id}
                  onClick={() => router.push(`/dashboard/parcels/${parcel.id}`)}
                  className="col-span-1 cursor-pointer flex flex-col items-end gap-1 justify-center p-3 rounded-xl bg-coal-fixed/70 hover:bg-coal-fixed transition duration-300"
                >
                  <h4 className="font-bold text-md text-white">{parcel.name}</h4>
                  <div className="font-normal text-sm text-action-primary flex items-center gap-1">
                    <span>متر مربع</span>
                    {toPersianNumber(Number(ownedAreaM2.toFixed(3)))}
                  </div>
                </motion.button>
              );
            })}
          </div>

          <div className="flex items-center gap-4 place-self-center">
            <span className="text-white font-normal text-lg">متر مربع</span>
            <h3 className="text-2xl text-action-primary font-bold xl:text-4xl">
              {toPersianNumber(Number(owner?.totalArea.toFixed(3)))}
            </h3>
          </div>
        </div>
      </motion.div>

      {/* General Info */}
      <div className="right-box col-span-12 lg:col-span-8">
        <div className="flex flex-col gap-2 mb-5 text-right">
          <h2 className="font-bold text-2xl">مشخصات</h2>
          <p>اطلاعات شناسایی و محدوده من</p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 lg:grid-cols-2 gap-4">
          <motion.div
            variants={itemVariants}
            className="col-span-1 xl:col-span-3 lg:col-span-2 col-start-1 row-start-1 p-4 rounded-xl bg-surface flex flex-col justify-between font-normal"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">شناسه یکتا</span>
              <TextInitial />
            </div>
            {owner?.id}
            <span className="break-all text-lg"></span>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 row-start-2 xl:col-start-3 xl:row-start-2 lg:col-start-2 lg:row-start-2 p-4 rounded-xl bg-surface text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">نام</span>
              <UserRound />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-base xl:text-xl">
              {faNum(owner?.name)}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 row-start-3 xl:col-start-2 xl:row-start-2 p-4 rounded-xl lg:col-start-1 lg:row-start-2 bg-surface text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">شماره تماس</span>
              <Phone />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-base xl:text-xl">
              {faNum(owner?.phone)}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 row-start-4 xl:col-start-1 xl:row-start-2 lg:col-start-2 lg:row-start-3 p-4 rounded-xl bg-surface text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">شماره تلفن دوم</span>
              <Phone />
            </div>

            <div className="flex items-center justify-end mt-5">
              <strong className="block font-bold text-base xl:text-xl">
                {faNum(owner?.secondPhoneNumber)}
              </strong>
            </div>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 row-start-5 xl:col-start-3 xl:row-start-3 lg:col-start-1 lg:row-start-3 p-4 rounded-xl bg-surface text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">نام پدر</span>
              <UserRoundPlus />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-base lg:text-base xl:text-xl">
              {owner?.fatherName}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 row-start-6 xl:col-start-2 xl:row-start-3 lg:col-start-2 lg:row-start-4 p-4 rounded-xl bg-surface text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">شناسه ملی</span>
              <FingerprintPattern />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-base xl:text-xl">
              {faNum(owner?.nationalId)}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 row-start-7 xl:col-start-1 xl:row-start-3 lg:col-start-1 lg:row-start-4 p-4 rounded-xl bg-surface text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">تاریخ ثبت</span>
              <CalendarDays />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-base xl:text-xl">
              {new Date(owner?.createdAt).toLocaleDateString('fa-IR')}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 row-start-8 xl:col-start-3 xl:row-start-4 lg:col-start-2 lg:row-start-5 p-4 rounded-xl bg-surface text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">ایمیل</span>
              <Mail />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-base xl:text-xl">
              {faNum(owner?.email)}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 row-start-9 xl:col-start-2 xl:row-start-4 lg:col-start-1 lg:row-start-5 p-4 rounded-xl bg-surface text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">نوع</span>
              <UserRoundPen />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-base xl:text-xl">
              {typeMap.get(owner.type)}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 row-start-10 xl:col-start-1 xl:row-start-4 lg:col-span-full lg:row-start-6 p-4 rounded-xl bg-surface text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">وضعیت</span>
              <Info />
            </div>

            <strong
            className={`mt-5 flex items-center justify-end gap-2 font-bold text-base xl:text-xl ${
              owner.status === 'active' ? 'text-action-success'
            : owner.status === 'pending' ? 'text-action-warning'
            : 'text-action-error'
            }`}
            >
              {statusMap.get(owner.status)}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-span-full row-start-11 xl:col-span-full xl:row-start-5 lg:col-span-full lg:row-start-7 p-4 rounded-xl bg-surface text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">توضیحات</span>
              <TextAlignEnd  />
            </div>

            <strong
            className='mt-5 flex items-center justify-end gap-2 font-semibold text-base xl:text-md'
            >
              {owner.notes}
            </strong>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
