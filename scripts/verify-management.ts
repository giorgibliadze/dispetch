import { db } from "../src/lib/db";
import { managementOrigin, verifyManagement } from "./lib/management-bootstrap";
import {
  readManagementCredentials,
  reportSetupError,
} from "./lib/management-prompts";
async function main() {
  const origin = managementOrigin();
  await verifyManagement(await readManagementCredentials(false), origin);
  console.log(
    `Login: ${origin}/management/login\nDashboard: ${origin}/management/dashboard`,
  );
}
main()
  .catch(reportSetupError)
  .finally(() => db.$disconnect());
