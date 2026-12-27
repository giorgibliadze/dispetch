import { Settings } from "@/components/platform/settings";
import { AccountScreen } from "../account-screen";
export default function Page() {
  return (
    <AccountScreen page="settings">
      {(language) => <Settings language={language} />}
    </AccountScreen>
  );
}
