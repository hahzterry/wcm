import {
    Alert,
    Button,
    CircularProgress,
    Stack,
} from "@mui/material";

import { Link, Navigate } from "react-router";

import { useAuth } from "../../auth/useAuth";
import { AuthLayout } from "./AuthLayout";

export default function AuthCallback() {
    const { user, loading, error } = useAuth();

    if (!loading && user) {
        return <Navigate to="/warehouses" replace />;
    }

    return (
        <AuthLayout
            title="Account verification"
            subtitle="Completing your secure authentication."
        >
            {loading ? (
                <CircularProgress />
            ) : (
                <Stack spacing={2}>
                    <Alert severity="warning">
                        {error ||
                            "No active session was established. Please sign in or request another confirmation email."}
                    </Alert>

                    <Button
                        component={Link}
                        to="/login"
                        variant="contained"
                    >
                        Continue to sign in
                    </Button>
                </Stack>
            )}
        </AuthLayout>
    );
}