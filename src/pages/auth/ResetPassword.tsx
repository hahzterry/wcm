import { useState, type FormEvent } from "react";

import {
    Alert,
    Button,
    CircularProgress,
    Stack,
    TextField,
} from "@mui/material";

import { Link, useNavigate } from "react-router";

import { supabase } from "../../lib/supabase";
import { useAuth } from "../../auth/useAuth";
import { AuthLayout } from "./AuthLayout";

export default function ResetPassword() {
    const { user, loading } = useAuth();
    const navigate = useNavigate();

    const [password, setPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();

        if (busy || !user) return;

        setError("");

        if (password.length < 12) {
            setError("Use at least 12 characters.");
            return;
        }

        if (password !== confirmation) {
            setError("Passwords do not match.");
            return;
        }

        setBusy(true);

        try {
            const { error } =
                await supabase.auth.updateUser({
                    password,
                });

            if (error) throw error;

            const { error: logoutError } =
                await supabase.auth.signOut();

            if (logoutError) throw logoutError;

            navigate("/login", {
                replace: true,
            });
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to update password."
            );
        } finally {
            setBusy(false);
        }
    }

    return (
        <AuthLayout
            title="Choose a new password"
            subtitle="Secure your WCM Intelligence account."
        >
            {loading ? (
                <CircularProgress />
            ) : !user ? (
                <Stack spacing={2}>
                    <Alert severity="warning">
                        Your recovery session is invalid or expired.
                    </Alert>

                    <Button
                        component={Link}
                        to="/forgot-password"
                        variant="contained"
                    >
                        Request another recovery link
                    </Button>
                </Stack>
            ) : (
                <Stack
                    component="form"
                    spacing={2}
                    onSubmit={handleSubmit}
                >
                    {error && (
                        <Alert severity="error">
                            {error}
                        </Alert>
                    )}

                    <TextField
                        label="New password"
                        type="password"
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) =>
                            setPassword(e.target.value)
                        }
                        required
                        disabled={busy}
                    />

                    <TextField
                        label="Confirm new password"
                        type="password"
                        autoComplete="new-password"
                        value={confirmation}
                        onChange={(e) =>
                            setConfirmation(e.target.value)
                        }
                        required
                        disabled={busy}
                    />

                    <Button
                        type="submit"
                        variant="contained"
                        size="large"
                        disabled={busy}
                    >
                        {busy
                            ? "Updating..."
                            : "Update password"}
                    </Button>
                </Stack>
            )}
        </AuthLayout>
    );
}
