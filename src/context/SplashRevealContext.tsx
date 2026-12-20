import React, { createContext, useContext } from 'react';

const SplashRevealContext = createContext<boolean>(false);

export const SplashRevealProvider: React.FC<{
  revealed: boolean;
  children: React.ReactNode;
}> = ({ revealed, children }) => (
  <SplashRevealContext.Provider value={revealed}>
    {children}
  </SplashRevealContext.Provider>
);

export function useSplashRevealed(): boolean {
  return useContext(SplashRevealContext);
}
