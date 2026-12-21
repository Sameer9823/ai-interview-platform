"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { signUpSchema, signInSchema } from "@/lib/validation";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, clearSession, getCurrent } from "@/lib/auth/session";
import { rateLimit, resetRateLimit } from "@/lib/auth/rate-limit";
import { db } from "@/lib/db/client";
import { dashboardFor } from "@/lib/permissions";
import { safeRedirect } from "@/lib/utils/safe-redirect";
import { fieldErrors, formValues, type FormState } from "@/lib/utils/form";
import { deleteRecording } from "@/lib/english/storage";

async function clientIp(): Promise<string> {
  const headersList = await headers();
  const forwarded = headersList.get("x-forwarded-for") ?? "";
  const ip = (forwarded.split(",")[0]?.trim() || headersList.get("x-real-ip")) ?? "unknown";
  return ip;
}

export async function signUpAction(_: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientIp();
  const limit = rateLimit(`signup:${ip}`, 5, 15 * 60_000);
  if (!limit.ok) return { formError: `Too many sign-up attempts from this address. Try again in ${Math.ceil(limit.retryAfterSec / 60)} minutes.`, values: {} };

  const values = formValues(fd, ["name", "email"]);
  const parsed = signUpSchema.safeParse({
    ...values,
    password: fd.get("password"),
    confirmPassword: fd.get("confirmPassword"),
    acceptTerms: fd.get("acceptTerms") === "on",
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  const email = parsed.data.email.trim().toLowerCase();
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) return { errors: { email: "An account with this email already exists" }, values };

  const passwordHash = await hashPassword(parsed.data.password);
  const devAdmin = process.env.ALLOW_DEV_ADMIN === "1" && !!process.env.DEV_ADMIN_EMAIL && process.env.DEV_ADMIN_EMAIL.trim().toLowerCase() === email;

  // Email verification requires an email provider (SMTP/SES/etc.); none is wired
  // up here, so accounts are marked verified and the shortcut is noted for launch.
  const user = await db.user.create({
    data: {
      email,
      name: parsed.data.name,
      passwordHash,
      emailVerified: new Date(),
      platformRole: devAdmin ? "ADMIN" : "NONE",
      profile: { create: { preferredLanguage: "en", skillsToImprove: [] } },
    },
  });

  await createSession(user.id);
  redirect("/onboarding");
}

export async function signInAction(_: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientIp();
  const values = formValues(fd, ["email", "next"]);
  const parsed = signInSchema.safeParse({ email: values.email, password: fd.get("password") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const email = parsed.data.email.trim().toLowerCase();
  // Limit by email and IP together so one shared IP cannot lock out every user
  // on it, and one user cannot be locked out from every IP.
  const key = `signin:${email}:${ip}`;
  const limit = rateLimit(key);
  if (!limit.ok) return { formError: `Too many attempts. Try again in ${Math.ceil(limit.retryAfterSec / 60)} minutes.`, values };

  const user = await db.user.findUnique({ where: { email } });
  const ok = await verifyPassword(parsed.data.password, user?.passwordHash);
  if (!user || !ok) return { formError: "Email or password is incorrect.", values };

  resetRateLimit(key);
  await createSession(user.id);
  redirect(safeRedirect(values.next, user.careerStage ? dashboardFor(user.careerStage) : "/onboarding"));
}

export async function signOutAction() {
  await clearSession();
  redirect("/");
}

/** Marks the account for deletion and removes stored recordings. */
export async function deleteAccountAction(_: FormState, fd: FormData): Promise<FormState> {
  const { session, record } = await getCurrent();
  if (!session || !record) return { formError: "Not signed in" };
  if (fd.get("confirm") !== "DELETE") return { formError: "Type DELETE to confirm account deletion." };

  // Remove stored recordings before the account is marked for deletion.
  const captures = await db.voiceCapture.findMany({
    where: { voiceSession: { session: { userId: record.id } } },
    select: { storageKey: true },
  });
  for (const c of captures) if (c.storageKey) await deleteRecording(c.storageKey).catch(() => {});
  const responses = await db.assessmentResponse.findMany({
    where: { attempt: { userId: record.id }, audioKey: { not: null } },
    select: { audioKey: true },
  });
  for (const r of responses) if (r.audioKey) await deleteRecording(r.audioKey).catch(() => {});

  await db.user.update({ where: { id: record.id }, data: { deletionRequestedAt: new Date() } });
  await clearSession();
  redirect("/");
}
