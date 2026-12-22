import { password as passwordSchema } from "../../src/schemas/platform";
import {
  ManagementTerminal,
  TerminalCancelled,
  TerminalInputError,
} from "./management-terminal";
import {
  ManagementSetupError,
  type ManagementPair,
  type ManagementAccountInput,
} from "./management-bootstrap";
export async function readManagementCredentials(
  profile: boolean,
): Promise<ManagementPair<ManagementAccountInput>> {
  let terminal: ManagementTerminal | undefined;
  const question = async (label: string, secret = false) => {
    if (!process.stdin.isTTY || !process.stdout.isTTY)
      throw new ManagementSetupError(
        "Missing bootstrap environment variables. Run interactively for masked prompts or supply the OWNER_BOOTSTRAP_* and DISPATCHER_BOOTSTRAP_* variables through a private environment.",
      );
    terminal ||= new ManagementTerminal();
    return terminal.read(label, secret);
  };
  try {
    const result = {} as ManagementPair;
    for (const key of ["owner", "dispatcher"] as const) {
      const prefix = key.toUpperCase() + "_BOOTSTRAP_",
        role = key.toUpperCase();
      const address =
        process.env[prefix + "EMAIL"] || (await question(`${role} email: `));
      const telephone = profile
        ? process.env[prefix + "PHONE"] ||
          (await question(`${role} phone (unique): `))
        : "";
      let secret = process.env[prefix + "PASSWORD"] || "";
      if (!secret) {
        while (true) {
          secret = await question(
            `${role} password (12–128 characters; masked): `,
            true,
          );
          if (!passwordSchema.safeParse(secret).success) {
            terminal!.message(
              "Password must contain 12–128 characters. Please try again.",
            );
            continue;
          }
          if (
            !profile ||
            secret ===
              (await question(`${role} confirm password (masked): `, true))
          )
            break;
          terminal!.message(
            `Passwords did not match. Please try again for ${role}.`,
          );
        }
      }
      result[key] = {
        email: address,
        phone: telephone,
        password: secret,
        firstName:
          process.env[prefix + "FIRST_NAME"] ||
          (key === "owner" ? "Owner" : "Dispatcher"),
        lastName: process.env[prefix + "LAST_NAME"] || "Account",
      };
    }
    terminal?.check();
    return result;
  } finally {
    terminal?.close();
  }
}
export function reportSetupError(error: unknown) {
  console.error(
    error instanceof ManagementSetupError || error instanceof TerminalInputError
      ? error.message
      : "Management setup failed. Check database connectivity, applied migrations, application availability and credential configuration. No secret details are logged.",
  );
  process.exitCode = error instanceof TerminalCancelled ? error.exitCode : 1;
}
