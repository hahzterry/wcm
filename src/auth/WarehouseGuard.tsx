import { useEffect, useState } from "react";

import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Paper,
    Stack,
    Typography,
} from "@mui/material";

import WarehouseRounded from "@mui/icons-material/WarehouseRounded";
import ShieldRounded from "@mui/icons-material/ShieldRounded";
import RefreshRounded from "@mui/icons-material/RefreshRounded";

import {
    Navigate,
    Outlet,
    useNavigate,
} from "react-router";

import {
    useAtomValue,
    useSetAtom,
} from "jotai";

import { useAuth } from "./useAuth";

import {
    activeWarehouseIdAtom,
    warehouseDataAtom,
    warehouseLoadingAtom,
    warehouseErrorAtom,
    clearWarehouseSessionAtom,
} from "../store/warehouseSession";

import {
    loadWarehouseData,
    subscribeToWarehouse,
} from "../services/warehouseService";


/* =========================================================
   TYPES
   ========================================================= */

interface WarehouseLoadState {
    warehouseId: string;
    userId: string;
    status: "ready" | "error";
    message?: string;
}


/* =========================================================
   ERROR HANDLING
   ========================================================= */

function getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }

    if (
        typeof error === "object" &&
        error !== null &&
        "message" in error &&
        typeof error.message === "string"
    ) {
        return error.message;
    }

    return "Unable to load warehouse data.";
}


/* =========================================================
   WAREHOUSE ACCESS GUARD
   ========================================================= */

export function WarehouseGuard() {

    const navigate = useNavigate();

    const { user } = useAuth();

    const warehouseId = useAtomValue(
        activeWarehouseIdAtom
    );

    const warehouseData = useAtomValue(
        warehouseDataAtom
    );

    const setWarehouseData = useSetAtom(
        warehouseDataAtom
    );

    const setWarehouseLoading = useSetAtom(
        warehouseLoadingAtom
    );

    const setWarehouseError = useSetAtom(
        warehouseErrorAtom
    );

    const clearWarehouseSession = useSetAtom(
        clearWarehouseSessionAtom
    );

    const [loadState, setLoadState] =
        useState<WarehouseLoadState | null>(null);

    const [retryKey, setRetryKey] = useState(0);

    const userId = user?.id;


/* =========================================================
   SUPABASE DATA SYNCHRONIZATION
   ========================================================= */

    useEffect(() => {

        if (!warehouseId || !userId) {
            return;
        }

        const selectedWarehouseId = warehouseId;
        const selectedUserId = userId;

        let active = true;
        let requestVersion = 0;

        let refreshTimer:
            ReturnType<typeof setTimeout> | undefined;

        setWarehouseData(null);
        setWarehouseLoading(true);
        setWarehouseError(null);


        async function load() {

            const currentRequest = ++requestVersion;

            try {

                const data = await loadWarehouseData(
                    selectedWarehouseId
                );

                if (
                    !active ||
                    currentRequest !== requestVersion
                ) {
                    return;
                }

                if (!data.warehouse.enabled) {
                    throw new Error(
                        "This warehouse has been disabled."
                    );
                }

                if (!data.role) {
                    throw new Error(
                        "You do not have access to this warehouse."
                    );
                }

                if (
                    data.warehouse.id !== selectedWarehouseId
                ) {
                    throw new Error(
                        "Warehouse identity verification failed."
                    );
                }

                setWarehouseData(data);
                setWarehouseError(null);

                setLoadState({
                    warehouseId: selectedWarehouseId,
                    userId: selectedUserId,
                    status: "ready",
                });

            } catch (error) {

                if (
                    !active ||
                    currentRequest !== requestVersion
                ) {
                    return;
                }

                const message = getErrorMessage(error);

                console.error(
                    "Warehouse synchronization failed:",
                    error
                );

                setWarehouseData(null);
                setWarehouseError(message);

                setLoadState({
                    warehouseId: selectedWarehouseId,
                    userId: selectedUserId,
                    status: "error",
                    message,
                });

            } finally {

                if (
                    active &&
                    currentRequest === requestVersion
                ) {
                    setWarehouseLoading(false);
                }

            }
        }


/* =========================================================
   INITIAL DATA LOAD
   ========================================================= */

        void load();


/* =========================================================
   REALTIME DATABASE UPDATES
   ========================================================= */

        const unsubscribe = subscribeToWarehouse(
            selectedWarehouseId,
            () => {

                if (!active) return;

                if (refreshTimer) {
                    clearTimeout(refreshTimer);
                }

                refreshTimer = setTimeout(() => {
                    void load();
                }, 500);

            }
        );


/* =========================================================
   PERIODIC ACCESS VERIFICATION
   ========================================================= */

        const accessInterval = setInterval(() => {

            if (active) {
                void load();
            }

        }, 60_000);


/* =========================================================
   CLEANUP
   ========================================================= */

        return () => {

            active = false;

            requestVersion++;

            if (refreshTimer) {
                clearTimeout(refreshTimer);
            }

            clearInterval(accessInterval);

            unsubscribe();

            setWarehouseData(null);
            setWarehouseLoading(false);
            setWarehouseError(null);

        };

    }, [
        warehouseId,
        userId,
        retryKey,
        setWarehouseData,
        setWarehouseLoading,
        setWarehouseError,
    ]);


/* =========================================================
   NAVIGATION ACTIONS
   ========================================================= */

    function handleRetry() {

        setLoadState(null);

        setRetryKey(
            (previous) => previous + 1
        );

    }

    function handleSwitchWarehouse() {

        clearWarehouseSession();

        navigate("/warehouses", {
            replace: true,
        });

    }


/* =========================================================
   AUTHENTICATION VALIDATION
   ========================================================= */

    if (!userId) {
        return <Navigate to="/login" replace />;
    }

    if (!warehouseId) {
        return <Navigate to="/warehouses" replace />;
    }


/* =========================================================
   SESSION VALIDATION
   ========================================================= */

    const matchesSelection =
        loadState?.warehouseId === warehouseId &&
        loadState?.userId === userId;


/* =========================================================
   ERROR SCREEN
   ========================================================= */

    if (
        matchesSelection &&
        loadState?.status === "error"
    ) {

        return (
            <Box
                sx={{
                    minHeight: "100dvh",
                    display: "grid",
                    placeItems: "center",
                    bgcolor: "background.default",
                    p: 3,
                }}
            >
                <Paper
                    variant="outlined"
                    sx={{
                        width: "100%",
                        maxWidth: 500,
                        p: 4,
                        borderRadius: 4,
                    }}
                >
                    <Stack spacing={3}>

                        <ShieldRounded
                            color="error"
                            sx={{
                                fontSize: 56,
                                alignSelf: "center",
                            }}
                        />

                        <Typography
                            variant="h5"
                            fontWeight={800}
                            textAlign="center"
                        >
                            Warehouse Access Error
                        </Typography>

                        <Alert severity="error">
                            {loadState.message ||
                                "Unable to connect to warehouse."}
                        </Alert>

                        <Typography
                            color="text.secondary"
                            textAlign="center"
                        >
                            Verify your warehouse permissions
                            and database connection.
                        </Typography>

                        <Button
                            variant="contained"
                            startIcon={<RefreshRounded />}
                            onClick={handleRetry}
                            fullWidth
                        >
                            Retry Connection
                        </Button>

                        <Button
                            variant="outlined"
                            onClick={handleSwitchWarehouse}
                            fullWidth
                        >
                            Return to Warehouses
                        </Button>

                    </Stack>
                </Paper>
            </Box>
        );

    }


/* =========================================================
   LOADING SCREEN
   ========================================================= */

    if (
        !matchesSelection ||
        loadState?.status !== "ready" ||
        !warehouseData ||
        warehouseData.warehouse.id !== warehouseId
    ) {

        return (
            <Box
                sx={{
                    minHeight: "100dvh",
                    display: "grid",
                    placeItems: "center",
                    bgcolor: "background.default",
                    p: 3,
                }}
            >
                <Stack
                    spacing={3}
                    alignItems="center"
                    textAlign="center"
                >

                    <Box
                        sx={{
                            width: 88,
                            height: 88,
                            borderRadius: 4,
                            bgcolor: "primary.main",
                            color: "primary.contrastText",
                            display: "grid",
                            placeItems: "center",
                            boxShadow: 4,
                        }}
                    >
                        <WarehouseRounded
                            sx={{ fontSize: 48 }}
                        />
                    </Box>

                    <Typography
                        variant="h4"
                        fontWeight={800}
                    >
                        WCM Intelligence
                    </Typography>

                    <CircularProgress size={36} />

                    <Typography
                        variant="h6"
                        fontWeight={700}
                    >
                        Connecting to Warehouse
                    </Typography>

                    <Typography color="text.secondary">
                        Synchronizing your secure warehouse
                        workspace with Supabase.
                    </Typography>

                    <Button
                        onClick={handleSwitchWarehouse}
                    >
                        Return to Warehouses
                    </Button>

                    <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                    >
                        <ShieldRounded
                            color="success"
                            fontSize="small"
                        />

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Secure authenticated workspace
                        </Typography>
                    </Stack>

                </Stack>
            </Box>
        );

    }


/* =========================================================
   AUTHORIZED WAREHOUSE ROUTES
   ========================================================= */

    return <Outlet />;

}


export default WarehouseGuard;