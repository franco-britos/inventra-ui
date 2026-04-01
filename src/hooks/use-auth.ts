import { useState, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { useAuthStore } from "@/stores/auth-store";
import { authApi } from "@/lib/api";
import type { ApiError, MfaChallengeResponse } from "@/types/api";
import { AxiosError } from "axios";

function isMfaChallenge(data: unknown): data is MfaChallengeResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    "mfaRequired" in data &&
    (data as MfaChallengeResponse).mfaRequired === true
  );
}

export interface MfaChallengeState {
  mfaToken: string;
  methods: ("totp" | "email")[];
  rememberMe: boolean;
}

export function useLogin() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const setCompany = useAuthStore((s) => s.setCompany);
  const navigate = useNavigate();
  const [mfaChallenge, setMfaChallenge] = useState<MfaChallengeState | null>(null);

  const clearMfaChallenge = useCallback(() => setMfaChallenge(null), []);

  const mutation = useMutation({
    mutationFn: ({
      email,
      password,
      rememberMe: _rememberMe,
    }: {
      email: string;
      password: string;
      rememberMe: boolean;
    }) =>
      authApi.login(email, password),
    onSuccess: (res, variables) => {
      if (isMfaChallenge(res.data)) {
        setMfaChallenge({
          mfaToken: res.data.mfaToken,
          methods: res.data.methods,
          rememberMe: variables.rememberMe,
        });
        return;
      }

      setAuth(
        res.data.user,
        res.data.accessToken,
        res.data.refreshToken,
        variables.rememberMe
      );

      if (res.data.employee) {
        setCompany(res.data.employee.companyId, res.data.employee.role);
        navigate("/dashboard");
      } else {
        navigate("/onboarding");
      }
    },
  });

  return { ...mutation, mfaChallenge, clearMfaChallenge };
}

export function useMfaVerify() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const setCompany = useAuthStore((s) => s.setCompany);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: ({
      mfaToken,
      code,
      method,
    }: {
      mfaToken: string;
      code: string;
      method: "totp" | "email";
      rememberMe?: boolean;
    }) => authApi.mfaVerify(mfaToken, code, method),
    onSuccess: (res, variables) => {
      setAuth(
        res.data.user,
        res.data.accessToken,
        res.data.refreshToken,
        variables.rememberMe ?? true
      );

      if (res.data.employee) {
        setCompany(res.data.employee.companyId, res.data.employee.role);
        navigate("/dashboard");
      } else {
        navigate("/onboarding");
      }
    },
  });
}

export function useMfaSendEmailCode() {
  return useMutation({
    mutationFn: ({ mfaToken }: { mfaToken: string }) =>
      authApi.mfaSendEmailCode(mfaToken),
  });
}

export function useReauth() {
  return useMutation({
    mutationFn: ({ password }: { password: string }) => authApi.reauth(password),
  });
}

export function useRegister() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      authApi.register(email, password),
    onSuccess: (res) => {
      setAuth(res.data.user, res.data.accessToken, res.data.refreshToken);
      navigate("/setup-mfa");
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: ({ email }: { email: string }) =>
      authApi.forgotPassword(email),
  });
}

export function useResetPassword() {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: ({
      token,
      password,
    }: {
      token: string;
      password: string;
    }) => authApi.resetPassword(token, password),
    onSuccess: () => {
      navigate("/login", { state: { passwordReset: true } });
    },
  });
}

export function useLogout() {
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  return () => {
    logout();
    navigate("/login");
  };
}

/** Extract a user-friendly error message from an API error */
export function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as ApiError | undefined;
    if (data?.error) return data.error;
    if (data?.errors) {
      const messages = Object.values(data.errors);
      const friendly = messages.find(
        (m) => !m.startsWith("Invalid input: expected")
      );
      if (friendly) return friendly;
      return "Please fill in all required fields.";
    }
  }
  return "Something went wrong. Please try again.";
}
