import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import PublicBar from "@/components/PublicBar";
import { signup } from "../actions";
import { getUser } from "@/lib/auth";
import { TRIAL_DAYS } from "@/lib/billing";

export const metadata = { title: "Start your free trial" };

export default async function Page() {
  if (await getUser()) redirect("/app");
  return (
    <>
      <PublicBar />
      <div className="narrow">
        <h1 style={{ fontSize: 34 }}>Start your free trial</h1>
        <p className="note" style={{ fontSize: 16, margin: "8px 0 18px" }}>
          {TRIAL_DAYS} days free. No card needed.
        </p>
        <AuthForm mode="signup" action={signup} />
      </div>
    </>
  );
}
