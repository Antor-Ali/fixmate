import { api } from "@/lib/api/client";
import type { ApiResponse, Role, User } from "@/lib/types";

export type SignUpPayload = {
  name: string;
  email: string;
  password: string;
  role: Extract<Role, "customer" | "technician">;
  phone?: string;
  area?: string;
};

export type ProfileUpdatePayload = {
  name?: string;
  image?: string | null;
  phone?: string;
  area?: string;
  bio?: string;
};

/** BetterAuth email/password sign-up. New users default to the chosen role. */
export async function signUp(payload: SignUpPayload) {
  const { data } = await api.post("/api/auth/sign-up/email", payload);
  return data as { token?: string; user?: Partial<User> };
}

/** BetterAuth email/password sign-in. Sets the HTTP-only session cookie. */
export async function signIn(email: string, password: string) {
  const { data } = await api.post("/api/auth/sign-in/email", {
    email,
    password,
  });
  return data as { token?: string; user?: Partial<User> };
}

export async function signOut() {
  await api.post("/api/auth/sign-out");
}

/** Fresh application profile for the current session. */
export async function getMe() {
  const { data } = await api.get<ApiResponse<User>>("/api/users/me");
  return data.data;
}

export async function updateProfile(payload: ProfileUpdatePayload) {
  const { data } = await api.patch<ApiResponse<User>>("/api/users/me", payload);
  return data.data;
}
