// Exercises the real prompt reader only. Never invokes bootstrap or login/database writes.
import {
  readManagementCredentials,
  reportSetupError,
} from "../../scripts/lib/management-prompts";
import { db } from "../../src/lib/db";
const injectError = () =>
  process.stdin.emit("error", new Error("Synthetic terminal failure"));
if (process.env.PROMPT_TEST_INJECT_ERROR === "true")
  process.once("SIGUSR2", injectError);
console.log(`PROMPT_TEST_PID:${process.pid}`);
readManagementCredentials(process.argv[2] !== "verify")
  .then((result) => {
    if (
      result.owner.password !== process.env.PROMPT_TEST_EXPECT_OWNER ||
      result.dispatcher.password !==
        process.env.PROMPT_TEST_EXPECT_DISPATCHER ||
      result.owner.email !==
        (process.env.PROMPT_TEST_EXPECT_OWNER_EMAIL ||
          process.env.OWNER_BOOTSTRAP_EMAIL) ||
      result.dispatcher.email !==
        (process.env.PROMPT_TEST_EXPECT_DISPATCHER_EMAIL ||
          process.env.DISPATCHER_BOOTSTRAP_EMAIL) ||
      (process.argv[2] !== "verify" &&
        (result.owner.phone !==
          (process.env.PROMPT_TEST_EXPECT_OWNER_PHONE ||
            process.env.OWNER_BOOTSTRAP_PHONE) ||
          result.dispatcher.phone !==
            (process.env.PROMPT_TEST_EXPECT_DISPATCHER_PHONE ||
              process.env.DISPATCHER_BOOTSTRAP_PHONE)))
    )
      throw new Error("Captured input differed from expected input (redacted)");
    console.log("PROMPT_CAPTURE_OK");
  })
  .catch(reportSetupError)
  .finally(async () => {
    process.removeListener("SIGUSR2", injectError);
    await new Promise<void>((resolve) => {
      const timeout = setTimeout(() => {
        process.exitCode = 1;
        resolve();
      }, 10000);
      process.once("SIGUSR2", () => {
        clearTimeout(timeout);
        resolve();
      });
      console.log("PROMPT_RESTORED_READY");
    });
    await db.$disconnect();
  });
