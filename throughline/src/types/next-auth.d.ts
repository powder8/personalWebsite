import type { DefaultSession } from 'next-auth';

/** Extra fields we put on the session/JWT: app role + linked athlete record. */
declare module 'next-auth' {
  interface Session {
    user: {
      /** users.id — used for coach→athlete assignment scoping. */
      id: string;
      role: 'admin' | 'coach' | 'athlete';
      athleteId: string | null;
      /** Signed in only for the badoo.net theory test: no athlete record. */
      learner?: boolean;
    } & DefaultSession['user'];
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role?: 'admin' | 'coach' | 'athlete';
    athleteId?: string | null;
    learner?: boolean;
  }
}
