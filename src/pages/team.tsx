import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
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
          <h1 className="text-2xl font-bold tracking-tight">Team</h1>
          <p className="text-muted-foreground">
            Manage your team members and invitations.
          </p>
        </div>
        {canInvite && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <UserPlus className="mr-2 h-4 w-4" />
                Invite Member
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Invite Team Member</DialogTitle>
                <DialogDescription>
                  Send an invitation to join your company.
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
                      Invitation sent successfully! Share the invite link with the
                      team member.
                    </AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label>Email</Label>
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
                    <Label>First name</Label>
                    <Input
                      value={form.firstName}
                      onChange={(e) =>
                        setForm({ ...form, firstName: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Last name</Label>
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
                  <Label>Role</Label>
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
                      <SelectItem value="staff">Staff</SelectItem>
                      <SelectItem value="manager">Manager</SelectItem>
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
                  Send Invitation
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Team Members</CardTitle>
          <CardDescription>
            Manage who has access to your company.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="py-8 text-center text-muted-foreground">
            Use the invite button to add team members. Invited users can accept
            via their invitation link.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
