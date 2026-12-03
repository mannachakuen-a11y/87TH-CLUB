"use server";
import { redirect } from "next/navigation";
import { authenticate, createSession, destroySession, registerCustomer } from "@/lib/auth";

export async function login(_: unknown, fd: FormData) {
  const u = authenticate(String(fd.get("email") ?? ""), String(fd.get("password") ?? ""));
  if (!u) return { error: "Incorrect email or password.", email: String(fd.get("email") ?? "") };
  await createSession(u.id);
  redirect("/account");
}

export async function register(_: unknown, fd: FormData) {
  try {
    const u = registerCustomer(String(fd.get("email") ?? ""), String(fd.get("password") ?? ""), String(fd.get("name") ?? ""));
    await createSession(u.id);
  } catch (e) { return { error: (e as Error).message, email: String(fd.get("email") ?? ""), name: String(fd.get("name") ?? "") }; }
  redirect("/account");
}

export async function logout() {
  await destroySession();
  redirect("/account");
}
