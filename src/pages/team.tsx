import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2, UserPlus } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useAuthStore } from "@/stores/auth-store";
import { invitesApi } from "@/lib/api";
import { getErrorMessage } from "@/hooks/use-auth";

export default function TeamPage() {
  const { t } = useTranslation();
  const companyId = useAuthStore((s) => s.companyId)!;
  const role = useAuthStore((s) => s.employeeRole);
  const [dialogOpen, setDialogOpen] = useState(false);

  // For now we show the invite form; a full employee list would need an endpoint
  const canInvite = role === "owner" || role === "manager";

  const [form, setForm] = useState({
    email: "",
    firstName: "",
    lastName: "",
    role: "staff" as "manager" | "staff",
  });

  const invite = useMutation({
    mutationFn: () =>
      invitesApi.create(companyId, {
        email: form.email,
        firstName: form.firstName,
        lastName: form.lastName,
        role: form.role,
      }),
    onSuccess: () => {
      setForm({ email: "", firstName: "", lastName: "", role: "staff" });
      setDialogOpen(false);
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("team.title")}</h1>
          <p className="text-muted-foreground">
            {t("team.description")}
          </p>
        </div>
        {canInvite && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <UserPlus className="mr-2 h-4 w-4" />
                {t("team.invite")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("team.inviteTitle")}</DialogTitle>
                <DialogDescription>
                  {t("team.inviteDescription")}
                </DialogDescription>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  invite.mutate();
                }}
                className="space-y-4"
              >
                {invite.isError && (
                  <Alert variant="destructive">
                    <AlertDescription>
                      {getErrorMessage(invite.error)}
                    </AlertDescription>
                  </Alert>
                )}

                {invite.isSuccess && (
                  <Alert>
                    <AlertDescription>
                      {t("team.inviteSuccess")}
                    </AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label>{t("common.email")}</Label>
                  <Input
                    type="email"
                    placeholder="colleague@company.com"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>{t("common.firstName")}</Label>
                    <Input
                      value={form.firstName}
                      onChange={(e) =>
                        setForm({ ...form, firstName: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("common.lastName")}</Label>
                    <Input
                      value={form.lastName}
                      onChange={(e) =>
                        setForm({ ...form, lastName: e.target.value })
                      }
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>{t("common.role")}</Label>
                  <Select
                    value={form.role}
                    onValueChange={(v) =>
                      setForm({ ...form, role: v as "manager" | "staff" })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="staff">{t("common.staff")}</SelectItem>
                      <SelectItem value="manager">{t("common.manager")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={invite.isPending}
                >
                  {invite.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {t("team.sendInvitation")}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("team.members")}</CardTitle>
          <CardDescription>
            {t("team.membersDescription")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="py-8 text-center text-muted-foreground">
            {t("team.empty")}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
