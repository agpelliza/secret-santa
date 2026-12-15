import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { decodeSignIn, SIGN_IN_COOKIE } from "@/server/cookies";
import { db } from "@/server/db";
import { limitsKey } from "@/server/env";
import { codeStepOpen } from "@/server/sign-in/code-step";
import { useOtherEmail } from "./actions";
import { CodeStep } from "./CodeStep";
import { EmailStep } from "./EmailStep";

export default async function SignIn({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await getTranslations("signIn");
  const signIn = decodeSignIn((await cookies()).get(SIGN_IN_COOKIE)?.value);
  const codeStep = signIn?.step === "code" && (await codeStepOpen(db(), limitsKey(), signIn));
  const params = await searchParams;
  const late = "late" in params;
  return (
    <div className="screen">
      <Header title={t("title")} back={codeStep ? { label: t("back"), action: useOtherEmail } : { label: t("back"), href: "/" }} />
      <main>
        {codeStep ? (
          <CodeStep email={signIn!.email} unsure={"unsure" in params} />
        ) : (
          <EmailStep email={signIn?.email ?? ""} late={late} />
        )}
      </main>
    </div>
  );
}
