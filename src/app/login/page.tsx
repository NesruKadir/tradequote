import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import PublicBar from "@/components/PublicBar";
import { login } from "../actions";
import { getUser } from "@/lib/auth";

export const metadata = { title: "Log in" };

export default async function Page() {
  if (await getUser()) redirect("/app");
  return (
    <>
      <PublicBar />
      <div className="narrow">
        <h1 style={{ fontSize: 34, marginBottom: 18 }}>Welcome back</h1>
        <AuthForm mode="login" action={login} />
      </div>
    </>
  );
}
