import { faNum } from '@/app/util';
import type {
  OwnershipWithOwnerResponseDto,
  ParcelResponseDto,
  BlockResponseDto,
} from '@zaminnegar/api-client';
import { SquareArrowUpLeftExit } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { SvgPolygon, toSvgPolygon } from '../../SvgPolygon';
import { easeInOut, motion } from 'motion/react';
type OutLookItems =
  | {
      data: OwnershipWithOwnerResponseDto[] | undefined;
      level: 'parcel';
    }
  | {
      data: ParcelResponseDto[] | undefined;
      level: 'block';
    }
  | {
      data: BlockResponseDto[] | undefined;
      level: 'region';
    };

export default function OutLookItems(props: OutLookItems) {
  const router = useRouter();
  let item: React.ReactNode;

  switch (props.level) {
    case 'parcel':
      item = (
        <motion.div
          initial={{
            opacity: 0,
            scale: 0.95,
          }}
          animate={{
            scale: 1,
            opacity: 1,
          }}
          transition={{
            duration: 0.4,
            ease: easeInOut,
            damping: 20,
            stiffness: 300,
            type: 'spring',
            delay: 0.5,
          }}
          className="flex flex-col gap-3"
        >
          {props.data?.map(({ owner, sharePct }) => (
            <div
              key={owner.id}
              className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-13 shrink-0 items-center justify-center rounded-xl bg-map-orange/15 text-2xl font-bold text-map-orange">
                  {owner.name.charAt(0)}
                </div>

                <div className="flex min-w-0 flex-col items-start gap-1">
                  <span className="max-w-full truncate text-lg font-semibold">
                    {owner.name}
                  </span>

                  <span className="text-sm text-text/70">
                    کد ملی: {faNum(owner.nationalId ?? 0)}
                  </span>
                </div>
              </div>

              <div className="flex w-full shrink-0 items-center justify-between gap-3 sm:w-auto sm:justify-start">
                <span className="inline-flex min-w-28 items-center justify-center whitespace-nowrap rounded-lg border border-map-orange/25 bg-map-orange/10 px-3 py-2 text-sm font-semibold text-map-orange">
                  سهم مالک: {faNum(sharePct)}٪
                </span>
                <button
                  type="button"
                  aria-label={`مشاهده جزئیات مالک ${owner.name}`}
                  className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg transition hover:bg-map-orange/10"
                  onClick={() => router.push(`/dashboard/owners/${owner.id}`)}
                >
                  <SquareArrowUpLeftExit
                    size={25}
                    color="var(--app-black-coal)"
                  />
                </button>
              </div>
            </div>
          ))}
        </motion.div>
      );
      break;
    case 'block':
      item = (
        <div className="flex flex-col gap-3">
          {props.data?.map((parcel) => {
            const polygon = toSvgPolygon(parcel.boundary?.geometry);
            return (
              <div
                key={parcel.id}
                className="flex items-center justify-between border border-surface-raised rounded-xl p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-map-yellow/30 w-13 h-13 rounded-lg flex items-center justify-center font-bold text-2xl text-map-yellow">
                    {polygon && (
                      <SvgPolygon
                        polygon={polygon}
                        width="40px"
                        height="30px"
                        stroke="var(--map-yellow)"
                        strokeWidth={2}
                        fill="color-mix(in srgb, var(--map-yellow) 20%, transparent)"
                      />
                    )}
                  </div>

                  <div className="flex flex-col items-start gap-1">
                    <span className="font-semibold text-lg">{parcel.name}</span>

                    <span>{faNum((parcel.areaM2 ?? 0) / 10000)} هکتار</span>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label={`مشاهده جزئیات قطعه ${parcel.name}`}
                  className="cursor-pointer"
                  onClick={() => router.push(`/dashboard/parcels/${parcel.id}`)}
                >
                  <SquareArrowUpLeftExit
                    size={25}
                    color="var(--app-black-coal)"
                  />
                </button>
              </div>
            );
          })}
        </div>
      );
      break;
    case 'region':
      item = (
        <div className="flex flex-col gap-3">
          {props.data?.map((block) => {
            const polygon = toSvgPolygon(block.boundary?.geometry);
            return (
              <div
                key={block.id}
                className="flex items-center justify-between border border-surface-raised rounded-xl p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-map-blue/30 w-13 h-13 rounded-lg flex items-center justify-center font-bold text-2xl text-map-blue">
                    {polygon && (
                      <SvgPolygon
                        polygon={polygon}
                        width="40px"
                        height="30px"
                        stroke="var(--map-blue)"
                        strokeWidth={2}
                        fill="color-mix(in srgb, var(--map-blue) 20%, transparent)"
                      />
                    )}
                  </div>

                  <div className="flex flex-col items-start gap-1">
                    <span className="font-semibold text-lg">{block.name}</span>

                    <span>{faNum((block.areaM2 ?? 0) / 1000)} هکتار</span>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label={`مشاهده جزئیات بلوک ${block.name}`}
                  className="cursor-pointer"
                  onClick={() => router.push(`/dashboard/blocks/${block.id}`)}
                >
                  <SquareArrowUpLeftExit
                    size={25}
                    color="var(--app-black-coal)"
                  />
                </button>
              </div>
            );
          })}
        </div>
      );
      break;
  }
  return <div className="min-h-0 flex-1 overflow-y-auto pl-2">{item}</div>;
}
