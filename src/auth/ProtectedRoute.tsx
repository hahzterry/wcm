import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Stack,
    Typography,
} from "@mui/material";

import {
    Navigate,
    Outlet,
    useLocation,
} from "react-router";

import type { ReactNode } from "react";

import { useAuth } from "./useAuth";

export function ProtectedRoute({
    children,
}: {
    children?: ReactNode;
}) {
    const { user, loading, error } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <Box
                sx={{
                    minHeight: "100dvh",
                    display: "grid",
                    placeItems: "center",
                    bgcolor: "background.default",
                }}
            >
                <Stack spacing={2} alignItems="center">
                    <CircularProgress />

                    <Typography variant="h6">
                        WCM Intelligence
                    </Typography>

                    <Typography color="text.secondary">
                        Restoring your secure session...
                    </Typography>
                </Stack>
            </Box>
        );
    }

    if (error && !user) {
        return (
            <Stack
                spacing={2}
                sx={{
                    maxWidth: 480,
                    mx: "auto",
                    mt: 10,
                    p: 3,
                }}
            >
                <Alert severity="error">
                    {error}
                </Alert>

                <Button
                    variant="contained"
                    onClick={() => window.location.reload()}
                >
                    Retry
                </Button>
            </Stack>
        );
    }

    if (!user) {
        return (
            <Navigate
                to="/login"
                replace
                state={{
                    from:
                        location.pathname +
                        location.search,
                }}
            />
        );
    }

    return children ?? <Outlet />;
}

export default ProtectedRoute;