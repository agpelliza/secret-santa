import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { decodeSignIn, SIGN_IN_COOKIE } from "@/server/cookies";
import { useOtherEmail } from "./actions";
import { CodeStep } from "./CodeStep";
import { EmailStep } from "./EmailStep";

export default async function SignIn() {
  const t = await getTranslations("signIn");
  const signIn = decodeSignIn((await cookies()).get(SIGN_IN_COOKIE)?.value);
  const codeStep = signIn?.step === "code";
  return (
    <div className="screen">
      <Header title={t("title")} back={codeStep ? { label: t("back"), action: useOtherEmail } : { label: t("back"), href: "/" }} />
      <main>
        {codeStep ? (
          <CodeStep email={signIn.email} />
        ) : (
          <EmailStep email={signIn?.email ?? ""} />
        )}
      </main>
    </div>
  );
}
