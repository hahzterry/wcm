import { useState, type FormEvent } from "react";

import {
    Alert,
    Button,
    CircularProgress,
    IconButton,
    InputAdornment,
    Stack,
    TextField,
    Typography,
} from "@mui/material";

import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

import {
    Link,
    Navigate,
    useNavigate,
} from "react-router";

import { useAuth } from "../../auth/useAuth";
import { AuthLayout } from "./AuthLayout";

export default function Login() {
    const { user, loading, signIn } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] =
        useState(false);

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();

        if (busy) return;

        setBusy(true);
        setError("");

        try {
            await signIn(email, password);

            navigate("/warehouses", {
                replace: true,
            });
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to sign in."
            );
        } finally {
            setBusy(false);
        }
    }

    if (!loading && user) {
        return <Navigate to="/warehouses" replace />;
    }

    return (
        <AuthLayout
            title="Welcome back"
            subtitle="Sign in to your warehouse workspace."
        >
            <Stack
                component="form"
                spacing={2.5}
                onSubmit={handleSubmit}
            >
                {error && (
                    <Alert severity="error">{error}</Alert>
                )}

                <TextField
                    label="Work email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    fullWidth
                    disabled={busy}
                />

                <TextField
                    label="Password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    fullWidth
                    disabled={busy}
                    slotProps={{
                        input: {
                            endAdornment: (
                                <InputAdornment position="end">
                                    <IconButton
                                        aria-label={
                                            showPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                        onClick={() =>
                                            setShowPassword(
                                                !showPassword
                                            )
                                        }
                                    >
                                        {showPassword
                                            ? <VisibilityOff />
                                            : <Visibility />}
                                    </IconButton>
                                </InputAdornment>
                            ),
                        },
                    }}
                />

                <Typography
                    component={Link}
                    to="/forgot-password"
                    color="primary"
                    textAlign="right"
                    variant="body2"
                >
                    Forgot password?
                </Typography>

                <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={busy || loading}
                    sx={{ py: 1.5, fontWeight: 700 }}
                >
                    {busy
                        ? <CircularProgress size={24} />
                        : "Sign in"}
                </Button>

                <Typography textAlign="center" variant="body2">
                    New to WCM Intelligence?{" "}
                    <Link to="/register">
                        Create an account
                    </Link>
                </Typography>
            </Stack>
        </AuthLayout>
    );
}