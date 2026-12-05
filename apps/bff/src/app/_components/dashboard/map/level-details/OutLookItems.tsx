import { faNum } from '@/app/util';
import {
  BlockDetailResponseDto,
  RegionDetailResponseDto,
  OwnershipWithOwnerResponseDto,
  ParcelResponseDto,
  BlockResponseDto,
} from '@zaminnegar/api-client';
import { SquareArrowUpLeftExit } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {} from '@zaminnegar/api-client';
import { SvgPolygon } from '../../SvgPolygon';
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
          {props.data?.map(({ owner }) => (
            <div
              key={owner.id}
              className="flex items-center justify-between border border-surface-raised rounded-xl p-3"
            >
              <div className="flex items-center gap-3">
                <div className="bg-map-orange/30 w-13 h-13 rounded-lg flex items-center justify-center font-bold text-2xl text-map-orange">
                  {owner.name.charAt(0)}
                </div>

                <div className="flex flex-col items-start gap-1">
                  <span className="font-semibold text-lg">{owner.name}</span>

                  <span>کد ملی: {faNum(owner.nationalId ?? 0)}</span>
                </div>
              </div>

              <button
                className="cursor-pointer"
                onClick={() => router.push(`/owners/${owner.id}`)}
              >
                <SquareArrowUpLeftExit
                  size={25}
                  color="var(--app-black-coal)"
                />
              </button>
            </div>
          ))}
        </motion.div>
      );
      break;
    case 'block':
      item = (
        <div className="flex flex-col gap-3">
          {props.data?.map((parcel) => (
            <div
              key={parcel.id}
              className="flex items-center justify-between border border-surface-raised rounded-xl p-3"
            >
              <div className="flex items-center gap-3">
                <div className="bg-map-yellow/30 w-13 h-13 rounded-lg flex items-center justify-center font-bold text-2xl text-map-yellow">
                  <SvgPolygon
                    polygon={parcel.boundary?.geometry}
                    width="40px"
                    height="30px"
                    stroke="var(--map-yellow)"
                    strokeWidth={2}
                    fill="color-mix(in srgb, var(--map-yellow) 20%, transparent)"
                  />
                </div>

                <div className="flex flex-col items-start gap-1">
                  <span className="font-semibold text-lg">{parcel.name}</span>

                  <span>{faNum((parcel.areaM2 ?? 0) / 10000)} هکتار</span>
                </div>
              </div>

              <button
                className="cursor-pointer"
                onClick={() => router.push(`/parcels/${parcel.id}`)}
              >
                <SquareArrowUpLeftExit
                  size={25}
                  color="var(--app-black-coal)"
                />
              </button>
            </div>
          ))}
        </div>
      );
      break;
    case 'region':
      item = (
        <div className="flex flex-col gap-3">
          {props.data?.map((block) => (
            <div
              key={block.id}
              className="flex items-center justify-between border border-surface-raised rounded-xl p-3"
            >
              <div className="flex items-center gap-3">
                <div className="bg-map-blue/30 w-13 h-13 rounded-lg flex items-center justify-center font-bold text-2xl text-map-blue">
                  <SvgPolygon
                    polygon={block.boundary?.geometry}
                    width="40px"
                    height="30px"
                    stroke="var(--map-blue)"
                    strokeWidth={2}
                    fill="color-mix(in srgb, var(--map-blue) 20%, transparent)"
                  />
                </div>

                <div className="flex flex-col items-start gap-1">
                  <span className="font-semibold text-lg">{block.name}</span>

                  <span>{faNum((block.areaM2 ?? 0) / 1000)} هکتار</span>
                </div>
              </div>

              <button
                className="cursor-pointer"
                onClick={() => router.push(`/blocks/${block.id}`)}
              >
                <SquareArrowUpLeftExit
                  size={25}
                  color="var(--app-black-coal)"
                />
              </button>
            </div>
          ))}
        </div>
      );
      break;
  }
  return <div className="h-65 overflow-y-scroll pl-2">{item}</div>;
}
