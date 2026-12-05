'use client'
import { createContext } from 'react';
import { CurrentUserResponseDto } from '@zaminnegar/api-client';

export const AuthContext = createContext<CurrentUserResponseDto | null>(null);

export function AuthContextProvider({
  value,
  children,
}: {
  value: CurrentUserResponseDto;
  children?: React.ReactNode;
}) {
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
