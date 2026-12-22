import { db } from "../src/lib/db";
import {
  bootstrapManagement,
  managementOrigin,
  verifyManagement,
} from "./lib/management-bootstrap";
import {
  readManagementCredentials,
  reportSetupError,
} from "./lib/management-prompts";
let committed = false;
async function main() {
  const origin = managementOrigin(),
    target = new URL(process.env.DATABASE_URL!);
  console.log(
    `Database target: ${target.hostname}:${target.port || "5432"}${target.pathname}`,
  );
  const credentials = await readManagementCredentials(true);
  const result = await bootstrapManagement(credentials);
  committed = true;
  console.log(
    `PostgreSQL confirmed: OWNER ${result.owner.created ? "created" : "already exists"}; DISPATCHER ${result.dispatcher.created ? "created" : "already exists"}. Existing users were not changed.`,
  );
  await verifyManagement(credentials, origin);
  console.log(
    `Login for both roles: ${origin}/management/login\nDashboard for both roles: ${origin}/management/dashboard`,
  );
}
main()
  .catch((error) => {
    reportSetupError(error);
    if (committed)
      console.error(
        "Accounts are stored in PostgreSQL. Start/check the app and run pnpm management:verify; do not reset the database.",
      );
  })
  .finally(() => db.$disconnect());
