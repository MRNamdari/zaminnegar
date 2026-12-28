import type { FC } from 'react';
import Image from 'next/image';
import { CircleChevronLeft } from 'lucide-react';
import HeroBackground from '../../../../../public/Golden Sunrise Over Verdant Valley.jpg';
import Link from 'next/link';

const HeroSection: FC = () => {
  return (
    <section id="home" className="snap-start">
      <figure className="flex h-screen items-center relative">
        <div
          className="absolute h-full w-full mix-blend-hard-light"
          style={{
            background: `radial-gradient(
            circle at 100% 40% in oklab,
            #F4F2ED 20%,
            transparent 50%
          )`,
            backdropFilter: 'blur(3px)',
            maskImage:
              'radial-gradient( circle at 100% 40% in oklab, #F4F2ED 30%, transparent 80% )',
          }}
        ></div>
        <figcaption className="relative text-right not-lg:w-full lg:min-w-xl min-h-fit h-3/5 px-8 lg:px-32">
          <h1 className="text-5xl xl:text-9xl font-black leading-relaxed">
            زمین‌نگار
          </h1>
          <h2 className="text-xl lg:text-3xl font-semibold">
            سامانه هوشمند مدیریت نوسازی اراضی
          </h2>
          <div
            dir="rtl"
            className="flex gap-3 w-full pt-20 justify-end lg:flex-row flex-col"
          >
            <Link
              href={'/login'}
              className="block rounded-full neu neu-depth-sm neu-surface-action-primary neu-interactive neu-shadow-light-[transparent] neu-shadow-dark-lime-400 text-2xl font-medium px-6 py-3"
            >
              شروع کنید
            </Link>
            <Link
              href={'/about'}
              className="flex items-center gap-4 text-2xl font-medium px-6 py-3 rounded-full neu neu-depth-sm neu-shadow-light-[transparent] neu-interactive neu-surface-surface"
            >
              <p>بیشتر بدانید</p>
              <CircleChevronLeft size={'32px'} />
            </Link>
          </div>
        </figcaption>
        <Image
          src={HeroBackground}
          alt="Golden Sunrise Over Verdant Valley"
          sizes="100vw"
          className="object-cover h-screen w-screen -z-1"
          placeholder="blur"
          fill
          fetchPriority="low"
        />
      </figure>
    </section>
  );
};

export default HeroSection;
