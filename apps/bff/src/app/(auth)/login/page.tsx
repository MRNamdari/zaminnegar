import LoginForm from '@/app/_components/auth/login/LoginForm';
import LoginBg from '../../../../public/login-back.png';
import type { Metadata } from 'next';
import Image from 'next/image';
import { getSession } from '@/app/_lib/auth/auth';
import { redirect } from 'next/navigation';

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
    <figure className="min-h-screen w-full bg-cover bg-bottom bg-no-repeat flex items-center">
      <Image
        src={LoginBg}
        alt="Login background image"
        fill
        className="object-cover"
        fetchPriority="low"
      />
      <div className="form_wrapper flex items-center justify-center min-w-full">
        <LoginForm />
      </div>
    </figure>
  );
}
