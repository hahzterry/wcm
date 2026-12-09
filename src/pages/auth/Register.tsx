import { useState, type FormEvent } from "react";

import {
    Alert,
    Button,
    LinearProgress,
    Stack,
    TextField,
    Typography,
} from "@mui/material";

import { Link, useNavigate } from "react-router";

import { useAuth } from "../../auth/useAuth";
import { AuthLayout } from "./AuthLayout";

export default function Register() {
    const { signUp } = useAuth();
    const navigate = useNavigate();

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [submitted, setSubmitted] = useState(false);

    const passwordProgress = Math.min(
        100,
        (password.length / 12) * 100
    );

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();

        if (busy) return;

        setError("");

        if (!fullName.trim()) {
            setError("Full name is required.");
            return;
        }

        if (password.length < 12) {
            setError("Use at least 12 password characters.");
            return;
        }

        if (password !== confirmation) {
            setError("Passwords do not match.");
            return;
        }

        setBusy(true);

        try {
            const hasSession = await signUp(
                email,
                password,
                fullName
            );

            if (hasSession) {
                navigate("/warehouses", {
                    replace: true,
                });
            } else {
                setSubmitted(true);
            }
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Registration failed."
            );
        } finally {
            setBusy(false);
        }
    }

    return (
        <AuthLayout
            title="Create your account"
            subtitle="Start building your intelligent warehouse workspace."
        >
            {submitted ? (
                <Stack spacing={2}>
                    <Alert severity="success">
                        If registration is available for this
                        email, you will receive a confirmation
                        link. Check your inbox.
                    </Alert>

                    <Button
                        component={Link}
                        to="/login"
                        variant="contained"
                    >
                        Return to sign in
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
                        label="Full name"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) =>
                            setFullName(e.target.value)
                        }
                        required
                        disabled={busy}
                    />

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

                    <TextField
                        label="Password"
                        type="password"
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) =>
                            setPassword(e.target.value)
                        }
                        required
                        disabled={busy}
                    />

                    <LinearProgress
                        variant="determinate"
                        value={passwordProgress}
                        color={
                            password.length >= 12
                                ? "success"
                                : "warning"
                        }
                    />

                    <Typography
                        variant="caption"
                        color="text.secondary"
                    >
                        Minimum 12 characters. Use a unique password.
                    </Typography>

                    <TextField
                        label="Confirm password"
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
                        sx={{ py: 1.5 }}
                    >
                        {busy
                            ? "Creating account..."
                            : "Create account"}
                    </Button>

                    <Typography
                        variant="body2"
                        textAlign="center"
                    >
                        Already registered?{" "}
                        <Link to="/login">Sign in</Link>
                    </Typography>
                </Stack>
            )}
        </AuthLayout>
    );
}