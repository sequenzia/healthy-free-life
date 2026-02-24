import dotenv from "dotenv";
import { resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

// Load .env.local before any @/ imports that depend on DATABASE_URL
dotenv.config({ path: resolve(__dirname, "../.env.local") });

const VALID_ROLES = ["user", "admin"] as const;
type Role = (typeof VALID_ROLES)[number];

async function prompt(
  rl: ReturnType<typeof createInterface>,
  question: string,
): Promise<string> {
  const answer = await rl.question(question);
  return answer.trim();
}

async function main() {
  // Dynamic imports so dotenv.config() runs first
  const { eq } = await import("drizzle-orm");
  const { db } = await import("@/db");
  const { users } = await import("@/db/schema");
  const { hashPassword, validatePasswordStrength } = await import(
    "@/lib/auth/passwords"
  );

  const rl = createInterface({ input: stdin, output: stdout });

  console.log("\n--- Create User ---\n");

  try {
    // Email
    const email = (await prompt(rl, "Email: ")).toLowerCase();
    if (!email || !email.includes("@")) {
      console.error("Error: Invalid email address");
      process.exit(1);
    }

    const existing = await db.query.users.findFirst({
      where: eq(users.email, email),
      columns: { id: true },
    });
    if (existing) {
      console.error(`Error: ${email} is already registered`);
      process.exit(1);
    }

    // Name
    const name = await prompt(rl, "Name: ");
    if (!name) {
      console.error("Error: Name is required");
      process.exit(1);
    }

    // Password
    const password = await prompt(rl, "Password: ");
    const strength = validatePasswordStrength(password);
    if (!strength.valid) {
      console.error(`Error: ${strength.message}`);
      process.exit(1);
    }

    // Role
    const roleInput =
      (await prompt(rl, "Role (user/admin) [user]: ")) || "user";
    if (!VALID_ROLES.includes(roleInput as Role)) {
      console.error(`Error: Role must be one of: ${VALID_ROLES.join(", ")}`);
      process.exit(1);
    }
    const role = roleInput as Role;

    // Create user
    const passwordHash = await hashPassword(password);

    const [newUser] = await db
      .insert(users)
      .values({
        email,
        name,
        passwordHash,
        role,
        status: "active",
        emailVerified: new Date(),
      })
      .returning({ id: users.id, email: users.email, role: users.role });

    console.log(
      `\n✓ User created: ${newUser.email} (role: ${newUser.role}, id: ${newUser.id})`,
    );
  } finally {
    rl.close();
    process.exit(0);
  }
}

main();
