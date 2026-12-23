export type UserRole = 'admin' | 'member';

/** The signed-in person as the rest of the API sees them. Never includes the password hash. */
export interface AuthenticatedUser {
  id: string;
  email: string;
  displayName: string;
  phoneNumber: string | null;
  role: UserRole;
  mustChangePassword: boolean;
}
