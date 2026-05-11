import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { Warehouse, Loader2 } from "lucide-react";
import { toast } from "sonner";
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
import { useLogin, getErrorMessage } from "@/hooks/use-auth";
import { LanguageSelect } from "@/components/language-select";
import MfaVerify from "./mfa-verify";

export default function LoginPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const login = useLogin();
  const routerLocation = useLocation();
  const navigate = useNavigate();
  const pageState = (routerLocation.state as { passwordReset?: boolean; sessionExpired?: boolean } | null);
  const passwordReset = pageState?.passwordReset;
  const sessionExpired = pageState?.sessionExpired;

  useEffect(() => {
    const expiredFromStorage = sessionStorage.getItem("inventra-session-expired") === "1";
    if (sessionExpired || expiredFromStorage) {
      toast.warning(t("auth.login.sessionExpired"));
      sessionStorage.removeItem("inventra-session-expired");
    }

    if (pageState) {
      navigate(routerLocation.pathname, { replace: true });
    }
  }, [sessionExpired, pageState, navigate, routerLocation.pathname, t]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    login.mutate({ email, password, rememberMe });
  }

  if (login.mfaChallenge) {
    return (
      <MfaVerify
        challenge={login.mfaChallenge}
        onBack={() => {
          login.clearMfaChallenge();
          login.reset();
        }}
      />
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <LanguageSelect compact className="absolute right-4 top-4" />
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
            <Warehouse className="h-6 w-6 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl">{t("auth.login.title")}</CardTitle>
          <CardDescription>
            {t("auth.login.description")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {passwordReset && (
              <Alert>
                <AlertDescription>
                  {t("auth.login.passwordReset")}
                </AlertDescription>
              </Alert>
            )}

            {login.isError && (
              <Alert variant="destructive">
                <AlertDescription>
                  {getErrorMessage(login.error)}
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">{t("common.email")}</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                autoFocus
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                id="remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border border-input"
              />
              <Label htmlFor="remember-me" className="text-sm text-muted-foreground">
                {t("auth.login.rememberMe")}
              </Label>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">{t("common.password")}</Label>
                <Link
                  to="/forgot-password"
                  className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  {t("auth.login.forgotPassword")}
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                minLength={8}
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={login.isPending}
            >
              {login.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {t("auth.login.submit")}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              {t("auth.login.noAccount")}{" "}
              <Link
                to="/register"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                {t("auth.login.createOne")}
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
