import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { decodeSignIn, SIGN_IN_COOKIE } from "@/server/cookies";
import { EmailStep } from "./EmailStep";

export default async function SignIn() {
  const t = await getTranslations("signIn");
  const signIn = decodeSignIn((await cookies()).get(SIGN_IN_COOKIE)?.value);
  const codeStep = signIn?.step === "code";
  return (
    <div className="screen">
      <Header title={t("title")} back={{ label: t("back"), href: "/" }} />
      <main>
        {codeStep ? (
          <>
            <h1 className="big" tabIndex={-1}>{t("codeHeading")}</h1>
            <p className="muted">{t.rich("codeLede", { email: signIn.email, b: (chunks) => <b>{chunks}</b> })}</p>
          </>
        ) : (
          <EmailStep email={signIn?.email ?? ""} />
        )}
      </main>
    </div>
  );
}
