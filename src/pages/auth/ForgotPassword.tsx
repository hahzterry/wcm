import { useState, type FormEvent } from "react";

import {
    Alert,
    Button,
    Stack,
    TextField,
} from "@mui/material";

import { Link } from "react-router";

import { supabase } from "../../lib/supabase";
import { AuthLayout } from "./AuthLayout";

export default function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();

        if (busy) return;

        setBusy(true);
        setError("");

        try {
            const { error } =
                await supabase.auth.resetPasswordForEmail(
                    email.trim(),
                    {
                        redirectTo:
                            `${window.location.origin}/reset-password`,
                    }
                );

            if (error) throw error;

            setSent(true);
        } catch {
            setError(
                "Unable to send a recovery email. Please try again."
            );
        } finally {
            setBusy(false);
        }
    }

    return (
        <AuthLayout
            title="Reset your password"
            subtitle="Enter your work email to request a secure recovery link."
        >
            <Stack
                component="form"
                spacing={2}
                onSubmit={handleSubmit}
            >
                {error && (
                    <Alert severity="error">{error}</Alert>
                )}

                {sent ? (
                    <Alert severity="success">
                        If an account exists for this email,
                        a password recovery link will be sent.
                    </Alert>
                ) : (
                    <>
                        <TextField
                            label="Work email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) =>
                                setEmail(e.target.value)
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
                                ? "Sending..."
                                : "Send recovery link"}
                        </Button>
                    </>
                )}

                <Button component={Link} to="/login">
                    Back to sign in
                </Button>
            </Stack>
        </AuthLayout>
    );
}