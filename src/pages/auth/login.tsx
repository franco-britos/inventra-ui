import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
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
import MfaVerify from "./mfa-verify";

export default function LoginPage() {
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
      toast.warning("Your session expired due to inactivity. Please sign in again.");
      sessionStorage.removeItem("inventra-session-expired");
    }

    if (pageState) {
      navigate(routerLocation.pathname, { replace: true });
    }
  }, [sessionExpired, pageState, navigate, routerLocation.pathname]);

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
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
            <Warehouse className="h-6 w-6 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl">Welcome back</CardTitle>
          <CardDescription>
            Sign in to your Inventra account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {passwordReset && (
              <Alert>
                <AlertDescription>
                  Your password has been reset. Sign in with your new password.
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
              <Label htmlFor="email">Email</Label>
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
                Keep me signed in
              </Label>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link
                  to="/forgot-password"
                  className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  Forgot password?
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
              Sign in
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              Don&apos;t have an account?{" "}
              <Link
                to="/register"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Create one
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
