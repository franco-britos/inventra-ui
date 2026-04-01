import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { Loader2, ShieldCheck, Smartphone, Mail } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuthStore } from "@/stores/auth-store";
import { authApi, mfaApi } from "@/lib/api";
import { getErrorMessage } from "@/hooks/use-auth";

export default function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const role = useAuthStore((s) => s.employeeRole);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Account and company settings.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>Your account details.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Email</span>
            <span className="text-sm font-medium">{user?.email}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Role</span>
            <Badge variant="secondary" className="capitalize">
              {role ?? "—"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <MfaSecurityCard />
    </div>
  );
}

// ── MFA Security Card ────────────────────────────────────────────

function MfaSecurityCard() {
  const queryClient = useQueryClient();

  const { data: mfaStatus, isLoading } = useQuery({
    queryKey: ["mfa-status"],
    queryFn: () => mfaApi.status().then((r) => r.data),
  });

  const [totpSetupOpen, setTotpSetupOpen] = useState(false);
  const [totpDisableOpen, setTotpDisableOpen] = useState(false);
  const [emailSetupOpen, setEmailSetupOpen] = useState(false);
  const [emailDisableOpen, setEmailDisableOpen] = useState(false);

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["mfa-status"] });
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" />
            Security
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" />
            Security
          </CardTitle>
          <CardDescription>
            Manage two-factor authentication methods.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* TOTP row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Smartphone className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Authenticator app</p>
                <p className="text-xs text-muted-foreground">
                  Use an app like Google Authenticator or Authy
                </p>
              </div>
            </div>
            {mfaStatus?.totpEnabled ? (
              <div className="flex items-center gap-2">
                <Badge variant="secondary">Enabled</Badge>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setTotpDisableOpen(true)}
                >
                  Disable
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTotpSetupOpen(true)}
              >
                Set up
              </Button>
            )}
          </div>

          {/* Email row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Email code</p>
                <p className="text-xs text-muted-foreground">
                  Receive a one-time code at your email address
                </p>
              </div>
            </div>
            {mfaStatus?.emailEnabled ? (
              <div className="flex items-center gap-2">
                <Badge variant="secondary">Enabled</Badge>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEmailDisableOpen(true)}
                >
                  Disable
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEmailSetupOpen(true)}
              >
                Enable
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <TotpSetupDialog
        open={totpSetupOpen}
        onOpenChange={setTotpSetupOpen}
        onSuccess={invalidate}
      />
      <TotpDisableDialog
        open={totpDisableOpen}
        onOpenChange={setTotpDisableOpen}
        onSuccess={invalidate}
      />
      <EmailMfaSetupDialog
        open={emailSetupOpen}
        onOpenChange={setEmailSetupOpen}
        onSuccess={invalidate}
      />
      <EmailMfaDisableDialog
        open={emailDisableOpen}
        onOpenChange={setEmailDisableOpen}
        onSuccess={invalidate}
      />
    </>
  );
}

// ── TOTP Setup Dialog ────────────────────────────────────────────

function TotpSetupDialog({
  open,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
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
    onSuccess: () => {
      onOpenChange(false);
      onSuccess();
      resetState();
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  function resetState() {
    setUri(null);
    setCode("");
    setPassword("");
    setError(null);
  }

  function handleOpenChange(open: boolean) {
    if (!open) resetState();
    onOpenChange(open);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Set up authenticator app</DialogTitle>
          <DialogDescription>
            {!uri
              ? "You'll need an authenticator app on your phone to generate verification codes."
              : "Scan the QR code below with your authenticator app, then enter the 6-digit code it shows to verify."}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <Label htmlFor="totp-password">Confirm password</Label>
          <Input
            id="totp-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="Enter your password"
          />
        </div>

        {!uri ? (
          <div className="space-y-4">
            <div className="rounded-lg border bg-muted/50 p-4 space-y-3">
              <p className="text-sm font-medium">How it works</p>
              <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
                <li>
                  Install an authenticator app such as{" "}
                  <span className="font-medium text-foreground">Google Authenticator</span>,{" "}
                  <span className="font-medium text-foreground">Authy</span>, or{" "}
                  <span className="font-medium text-foreground">1Password</span>
                </li>
                <li>Scan the QR code we generate with the app</li>
                <li>The app will show a 6-digit code that refreshes every 30 seconds</li>
                <li>Enter that code here to finish setup</li>
              </ol>
              <p className="text-xs text-muted-foreground">
                After setup, you'll be asked for a code from your app each time you sign in.
              </p>
            </div>

            <div className="flex justify-center">
              <Button
                onClick={() => setup.mutate()}
                disabled={setup.isPending || password.length === 0}
              >
                {setup.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Generate QR code
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-center rounded-lg border bg-white p-4">
              <QRCodeSVG value={uri} size={200} />
            </div>

            <p className="text-xs text-center text-muted-foreground">
              Open your authenticator app, tap the <span className="font-medium text-foreground">+</span> button,
              and scan this QR code. The app will add Inventra and start showing codes.
            </p>

            <div className="space-y-2">
              <Label htmlFor="totp-code">Enter the 6-digit code from your app</Label>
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
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          {uri && (
            <Button
              onClick={() => confirm.mutate()}
              disabled={confirm.isPending || code.length !== 6 || password.length === 0}
            >
              {confirm.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Verify & enable
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── TOTP Disable Dialog ──────────────────────────────────────────

function TotpDisableDialog({
  open,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const [password, setPassword] = useState("");
  const disable = useMutation({
    mutationFn: async () => {
      const reauthToken = (await authApi.reauth(password)).data.reauthToken;
      return mfaApi.totpDisable(reauthToken);
    },
    onSuccess: () => {
      onOpenChange(false);
      onSuccess();
      setPassword("");
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Disable authenticator app</DialogTitle>
          <DialogDescription>
            Are you sure you want to disable authenticator app verification?
            You will no longer be prompted for a code when signing in.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="totp-disable-password">Confirm password</Label>
          <Input
            id="totp-disable-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="Enter your password"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => disable.mutate()}
            disabled={disable.isPending || password.length === 0}
          >
            {disable.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Disable
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Email MFA Setup Dialog ───────────────────────────────────────

function EmailMfaSetupDialog({
  open,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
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
    onSuccess: () => {
      onOpenChange(false);
      onSuccess();
      resetState();
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  function resetState() {
    setCodeSent(false);
    setCode("");
    setPassword("");
    setError(null);
  }

  function handleOpenChange(open: boolean) {
    if (!open) resetState();
    onOpenChange(open);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Enable email verification</DialogTitle>
          <DialogDescription>
            {codeSent
              ? "Enter the 6-digit code sent to your email."
              : "We'll send a verification code to your email to confirm setup."}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <Label htmlFor="email-mfa-password">Confirm password</Label>
          <Input
            id="email-mfa-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="Enter your password"
          />
        </div>

        {!codeSent ? (
          <div className="flex justify-center py-4">
            <Button
              onClick={() => enable.mutate()}
              disabled={enable.isPending || password.length === 0}
            >
              {enable.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Send verification code
            </Button>
          </div>
        ) : (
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
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          {codeSent && (
            <Button
              onClick={() => confirm.mutate()}
              disabled={confirm.isPending || code.length !== 6 || password.length === 0}
            >
              {confirm.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Verify & enable
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Email MFA Disable Dialog ─────────────────────────────────────

function EmailMfaDisableDialog({
  open,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const [password, setPassword] = useState("");
  const disable = useMutation({
    mutationFn: async () => {
      const reauthToken = (await authApi.reauth(password)).data.reauthToken;
      return mfaApi.emailDisable(reauthToken);
    },
    onSuccess: () => {
      onOpenChange(false);
      onSuccess();
      setPassword("");
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Disable email verification</DialogTitle>
          <DialogDescription>
            Are you sure you want to disable email code verification?
            You will no longer receive a code when signing in.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="email-disable-password">Confirm password</Label>
          <Input
            id="email-disable-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="Enter your password"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => disable.mutate()}
            disabled={disable.isPending || password.length === 0}
          >
            {disable.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Disable
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
