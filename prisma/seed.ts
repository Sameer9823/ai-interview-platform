import "server-only";

// Development seed only. Creates two users WITHOUT passwords, so nobody can sign in with them.
// Use the real sign up flow to create accounts you can sign in with.
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed in production");

  await db.user.upsert({
    where: { email: "student.seed@example.com" },
    update: {},
    create: {
      email: "student.seed@example.com",
      name: "Seed Student",
      careerStage: "STUDENT",
      emailVerified: new Date(),
      onboardingCompletedAt: new Date(),
      profile: {
        create: {
          careerDomain: "Software engineering",
          targetRole: "Software engineer",
          experienceLevel: "BEGINNER",
          educationLevel: "BACHELORS",
          degree: "Computer Science",
        },
      },
    },
  });
  await db.user.upsert({
    where: { email: "professional.seed@example.com" },
    update: {},
    create: {
      email: "professional.seed@example.com",
      name: "Seed Professional",
      careerStage: "PROFESSIONAL",
      emailVerified: new Date(),
      onboardingCompletedAt: new Date(),
      profile: {
        create: {
          careerDomain: "Software engineering",
          targetRole: "Engineering manager",
          experienceLevel: "ADVANCED",
          currentRole: "Backend developer",
          yearsOfExperience: 6,
          skillsToImprove: ["System design", "People management"],
        },
      },
    },
  });
  console.log("Seeded 2 development users (no passwords).");
}

main().finally(() => db.$disconnect());
