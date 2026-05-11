import { useState } from "react";
import { useNavigate } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { QRCodeSVG } from "qrcode.react";
import {
  ShieldCheck,
  Smartphone,
  Mail,
  Loader2,
  ArrowRight,
  Check,
} from "lucide-react";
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
import { authApi, mfaApi } from "@/lib/api";
import { getErrorMessage } from "@/hooks/use-auth";

type Step = "choose" | "totp" | "email" | "done";

export default function SetupMfaPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("choose");

  function handleContinue() {
    navigate("/onboarding");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-lg">
        {step === "choose" && (
          <ChooseMethod
            onSelect={setStep}
            onSkip={handleContinue}
          />
        )}
        {step === "totp" && (
          <TotpSetup
            onDone={() => setStep("done")}
            onBack={() => setStep("choose")}
          />
        )}
        {step === "email" && (
          <EmailSetup
            onDone={() => setStep("done")}
            onBack={() => setStep("choose")}
          />
        )}
        {step === "done" && (
          <SetupComplete onContinue={handleContinue} />
        )}
      </Card>
    </div>
  );
}

function ChooseMethod({
  onSelect,
  onSkip,
}: {
  onSelect: (method: Step) => void;
  onSkip: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
          <ShieldCheck className="h-6 w-6 text-primary-foreground" />
        </div>
        <CardTitle className="text-2xl">{t("common.security")}</CardTitle>
        <CardDescription>
          {t("settings.securityDescription")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <button
          onClick={() => onSelect("totp")}
          className="flex w-full items-center gap-4 rounded-lg border p-4 text-left transition-colors hover:bg-muted/60"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <Smartphone className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium">{t("settings.authenticatorApp")}</p>
            <p className="text-xs text-muted-foreground">
              {t("settings.authenticatorHelp")}
            </p>
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
        </button>

        <button
          onClick={() => onSelect("email")}
          className="flex w-full items-center gap-4 rounded-lg border p-4 text-left transition-colors hover:bg-muted/60"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <Mail className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium">{t("settings.emailCode")}</p>
            <p className="text-xs text-muted-foreground">
              {t("settings.emailCodeHelp")}
            </p>
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
        </button>

        <div className="pt-2">
          <Button
            variant="ghost"
            className="w-full text-muted-foreground"
            onClick={onSkip}
          >
            {t("common.skipForNow", { defaultValue: "Skip for now" })}
          </Button>
        </div>
      </CardContent>
    </>
  );
}

function TotpSetup({
  onDone,
  onBack,
}: {
  onDone: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const [uri, setUri] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const setup = useMutation({
    mutationFn: async () => {
      const reauthToken = (await authApi.reauth(password)).data.reauthToken;
      return mfaApi.totpSetup(reauthToken);
    },
    onSuccess: (res) => setUri(res.data.uri),
    onError: (err) => setError(getErrorMessage(err)),
  });

  const confirm = useMutation({
    mutationFn: async () => {
      const reauthToken = (await authApi.reauth(password)).data.reauthToken;
      return mfaApi.totpConfirm(code, reauthToken);
    },
    onSuccess: onDone,
    onError: (err) => setError(getErrorMessage(err)),
  });

  return (
    <>
      <CardHeader>
        <CardTitle>{t("settings.setupTotpTitle")}</CardTitle>
        <CardDescription>
          {!uri
            ? t("settings.authenticatorHelp")
            : t("settings.scanQr")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <Label htmlFor="setup-totp-password">{t("auth.register.confirmPassword")}</Label>
          <Input
            id="setup-totp-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="Enter your password"
          />
        </div>

        {!uri ? (
          <>
            <div className="rounded-lg border bg-muted/50 p-4 space-y-2">
              <ol className="text-sm text-muted-foreground space-y-1.5 list-decimal list-inside">
                <li>
                  Install an app like{" "}
                  <span className="font-medium text-foreground">Google Authenticator</span>{" "}
                  or{" "}
                  <span className="font-medium text-foreground">Authy</span>
                </li>
                <li>Scan the QR code we generate</li>
                <li>Enter the 6-digit code from the app</li>
              </ol>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onBack} className="flex-1">
                {t("common.back", { defaultValue: "Back" })}
              </Button>
              <Button
                onClick={() => setup.mutate()}
                disabled={setup.isPending || password.length === 0}
                className="flex-1"
              >
                {setup.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {t("settings.generateQr", { defaultValue: "Generate QR code" })}
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex justify-center rounded-lg border bg-white p-4">
              <QRCodeSVG value={uri} size={180} />
            </div>
            <p className="text-xs text-center text-muted-foreground">
              Open your authenticator app, tap <span className="font-medium text-foreground">+</span>,
              and scan this code.
            </p>
            <div className="space-y-2">
              <Label htmlFor="totp-code">{t("auth.mfa.verificationCode")}</Label>
              <Input
                id="totp-code"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                autoFocus
                className="text-center text-lg tracking-[0.3em] font-mono"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onBack} className="flex-1">
                {t("common.back", { defaultValue: "Back" })}
              </Button>
              <Button
                onClick={() => confirm.mutate()}
                disabled={confirm.isPending || code.length !== 6 || password.length === 0}
                className="flex-1"
              >
                {confirm.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {t("auth.mfa.verify")} & {t("common.enable")}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </>
  );
}

function EmailSetup({
  onDone,
  onBack,
}: {
  onDone: () => void;
  onBack: () => void;
}) {
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const enable = useMutation({
    mutationFn: async () => {
      const reauthToken = (await authApi.reauth(password)).data.reauthToken;
      return mfaApi.emailEnable(reauthToken);
    },
    onSuccess: () => setCodeSent(true),
    onError: (err) => setError(getErrorMessage(err)),
  });

  const confirm = useMutation({
    mutationFn: async () => {
      const reauthToken = (await authApi.reauth(password)).data.reauthToken;
      return mfaApi.emailConfirm(code, reauthToken);
    },
    onSuccess: onDone,
    onError: (err) => setError(getErrorMessage(err)),
  });

  return (
    <>
      <CardHeader>
        <CardTitle>Set up email verification</CardTitle>
        <CardDescription>
          {codeSent
            ? "Enter the 6-digit code we sent to your email."
            : "We'll send a verification code to your email to confirm setup."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <Label htmlFor="setup-email-password">Confirm password</Label>
          <Input
            id="setup-email-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="Enter your password"
          />
        </div>

        {!codeSent ? (
          <div className="flex gap-2">
            <Button variant="outline" onClick={onBack} className="flex-1">
              Back
            </Button>
            <Button
              onClick={() => enable.mutate()}
              disabled={enable.isPending || password.length === 0}
              className="flex-1"
            >
              {enable.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Send verification code
            </Button>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor="email-code">Verification code</Label>
              <Input
                id="email-code"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                autoFocus
                className="text-center text-lg tracking-[0.3em] font-mono"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onBack} className="flex-1">
                Back
              </Button>
              <Button
                onClick={() => confirm.mutate()}
                disabled={confirm.isPending || code.length !== 6 || password.length === 0}
                className="flex-1"
              >
                {confirm.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Verify & enable
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </>
  );
}

function SetupComplete({ onContinue }: { onContinue: () => void }) {
  return (
    <>
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-green-100">
          <Check className="h-6 w-6 text-green-600" />
        </div>
        <CardTitle className="text-2xl">You're all set!</CardTitle>
        <CardDescription>
          Two-factor authentication is now enabled. You'll be asked for a
          verification code each time you sign in.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button className="w-full" onClick={onContinue}>
          Continue to setup
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </CardContent>
    </>
  );
}
