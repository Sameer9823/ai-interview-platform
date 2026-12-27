"use server";
import { revalidatePath } from "next/cache";
import { profileSchemaFor } from "@/lib/validation";
import { requireUser } from "@/lib/auth/guard";
import { db } from "@/lib/db/client";
import { toProfile } from "@/lib/data/profile-mapper";
import { fieldErrors, type FormState } from "@/lib/utils/form";

export async function updateProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/profile");
  const parsed = profileSchemaFor(user.careerStage!).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const { name, ...rest } = parsed.data;
  await db.user.update({
    where: { id: user.id },
    data: {
      name,
      profile: {
        upsert: {
          create: toProfile(rest) as any,
          update: toProfile(rest) as any,
        },
      },
    },
  });

  revalidatePath("/", "layout");
  return { ok: true, message: "Profile saved" };
}