import LoginForm from '@/app/_components/auth/login/LoginForm';
import LightModeBackground from '../../../../public/Golden Sunrise Over Verdant Valley.jpg';
import DarkModeBackground from '../../../../public/Luminous Full Moon Over Misty Village.jpg';
import type { Metadata } from 'next';
import Image from 'next/image';
import { getSession } from '@/app/_lib/auth/auth';
import { redirect } from 'next/navigation';
import { LoginContainer } from './LoginContainer';
import AuthTransitionScreen, {
  TransitionScreenProvider,
} from '@/app/_components/auth/AuthTransitionScreen';

export const instant = false;

export const metadata: Metadata = {
  title: 'ورود',
};
export default async function LoginPage() {
  const user = await getSession();
  if (user && user.activeProjectId) {
    if (user.ownerId) {
      redirect('/portal');
    } else {
      redirect('/dashboard');
    }
  }
  return (
    <TransitionScreenProvider>
      <AuthTransitionScreen
        title="زمین نگار"
        description="فضای کاری شما در حال بارگذاری است. لطفاً چند لحظه صبر کنید."
        screenReaderText="در حال ورود به نقشه، لطفاً منتظر بمانید"
      />
      <figure className="min-h-screen w-full bg-cover bg-bottom bg-no-repeat grid">
        <LoginContainer className='place-self-end'>
          <LoginForm />
        </LoginContainer>
        <Image
          src={LightModeBackground}
          alt="Golden Sunrise Over Verdant Valley"
          placeholder="blur"
          sizes="100vw"
          fill
          className="object-cover opacity-100 -z-2 block dark:hidden"
          fetchPriority="low"
        />
        <Image
          src={DarkModeBackground}
          alt="Luminous Full Moon Over Misty Village"
          placeholder="blur"
          sizes="100vw"
          fill
          className="object-cover opacity-100 -z-2 hidden dark:block"
          fetchPriority="low"
        />
      </figure>
    </TransitionScreenProvider>
  );
}
