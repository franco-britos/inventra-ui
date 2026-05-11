import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2, ShieldCheck, ArrowLeft, Mail, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  useMfaVerify,
  useMfaSendEmailCode,
  getErrorMessage,
  type MfaChallengeState,
} from "@/hooks/use-auth";

interface MfaVerifyProps {
  challenge: MfaChallengeState;
  onBack: () => void;
}

export default function MfaVerify({ challenge, onBack }: MfaVerifyProps) {
  const { t } = useTranslation();
  const [code, setCode] = useState("");
  const [method, setMethod] = useState<"totp" | "email">(challenge.methods[0] ?? "totp");
  const [emailSent, setEmailSent] = useState(false);

  const verify = useMfaVerify();
  const sendEmail = useMfaSendEmailCode();

  const hasBothMethods =
    challenge.methods.includes("totp") && challenge.methods.includes("email");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    verify.mutate({
      mfaToken: challenge.mfaToken,
      code,
      method,
      rememberMe: challenge.rememberMe,
    });
  }

  function handleSendEmailCode() {
    sendEmail.mutate(
      { mfaToken: challenge.mfaToken },
      { onSuccess: () => setEmailSent(true) }
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
            <ShieldCheck className="h-6 w-6 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl">{t("auth.mfa.title")}</CardTitle>
          <CardDescription>
            {method === "totp"
              ? t("auth.mfa.totpDescription")
              : t("auth.mfa.emailDescription")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {verify.isError && (
              <Alert variant="destructive">
                <AlertDescription>
                  {getErrorMessage(verify.error)}
                </AlertDescription>
              </Alert>
            )}

            {method === "email" && !emailSent && (
              <div className="flex flex-col items-center gap-3">
                <p className="text-sm text-muted-foreground text-center">
                  {t("auth.mfa.emailPrompt")}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSendEmailCode}
                  disabled={sendEmail.isPending}
                >
                  {sendEmail.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Mail className="mr-2 h-4 w-4" />
                  )}
                  {t("auth.mfa.sendCode")}
                </Button>
              </div>
            )}

            {(method === "totp" || emailSent) && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="mfa-code">{t("auth.mfa.verificationCode")}</Label>
                  <Input
                    id="mfa-code"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    placeholder="000000"
                    value={code}
                    onChange={(e) =>
                      setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    required
                    autoFocus
                    autoComplete="one-time-code"
                    className="text-center text-2xl tracking-[0.5em] font-mono"
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={verify.isPending || code.length !== 6}
                >
                  {verify.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {t("auth.mfa.verify")}
                </Button>
              </>
            )}

            {hasBothMethods && (
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setMethod(method === "totp" ? "email" : "totp");
                  setCode("");
                  setEmailSent(false);
                  verify.reset();
                }}
              >
                {method === "totp" ? (
                  <>
                    <Mail className="mr-2 h-4 w-4" />
                    {t("auth.mfa.useEmail")}
                  </>
                ) : (
                  <>
                    <Smartphone className="mr-2 h-4 w-4" />
                    {t("auth.mfa.useTotp")}
                  </>
                )}
              </Button>
            )}

            <Button
              type="button"
              variant="link"
              className="w-full"
              onClick={onBack}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t("auth.mfa.backToLogin")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
