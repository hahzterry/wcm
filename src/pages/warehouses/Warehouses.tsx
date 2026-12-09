import { useEffect, useState } from "react";

import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    Container,
    Stack,
    TextField,
    Typography,
} from "@mui/material";

import WarehouseRounded from "@mui/icons-material/WarehouseRounded";
import AddRounded from "@mui/icons-material/AddRounded";
import LogoutRounded from "@mui/icons-material/LogoutRounded";
import LocationOnRounded from "@mui/icons-material/LocationOnRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import RefreshRounded from "@mui/icons-material/RefreshRounded";

import { useNavigate } from "react-router";
import { useSetAtom } from "jotai";

import { useAuth } from "../../auth/useAuth";

import {
    getWarehouses,
    type Warehouse,
} from "../../services/warehouseService";

import {
    activeWarehouseIdAtom,
} from "../../store/warehouseSession";

export default function Warehouses() {
    const navigate = useNavigate();
    const { user, signOut } = useAuth();

    const setActiveWarehouseId =
        useSetAtom(activeWarehouseIdAtom);

    const [warehouses, setWarehouses] =
        useState<Warehouse[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);
    const [loggingOut, setLoggingOut] = useState(false);

    useEffect(() => {
        let active = true;

        async function load() {
            try {
                const result = await getWarehouses();

                if (active) {
                    setWarehouses(result);
                    setError("");
                }
            } catch (error) {
                if (active) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load warehouses."
                    );
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        void load();

        return () => {
            active = false;
        };
    }, [refreshKey, user?.id]);

    function refresh() {
        setLoading(true);
        setRefreshKey((previous) => previous + 1);
    }

    function openWarehouse(warehouse: Warehouse) {
        if (!warehouse.enabled) return;

        setActiveWarehouseId(warehouse.id);

        navigate("/", {
            replace: true,
        });
    }

    async function handleLogout() {
        if (loggingOut) return;

        setLoggingOut(true);

        try {
            await signOut();
            setActiveWarehouseId(null);

            navigate("/login", {
                replace: true,
            });
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to sign out."
            );
        } finally {
            setLoggingOut(false);
        }
    }

    const filteredWarehouses = warehouses.filter(
        (warehouse) => {
            const query = search.trim().toLowerCase();

            return [
                warehouse.name,
                warehouse.code,
                warehouse.city,
                warehouse.state,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(query);
        }
    );

    return (
        <Box
            sx={{
                minHeight: "100dvh",
                bgcolor: "background.default",
            }}
        >
            <Box
                sx={{
                    bgcolor: "#0F172A",
                    color: "#FFFFFF",
                    py: 2,
                    px: 3,
                }}
            >
                <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    flexWrap="wrap"
                    gap={2}
                >
                    <Stack
                        direction="row"
                        spacing={1.5}
                        alignItems="center"
                    >
                        <WarehouseRounded />

                        <Typography
                            variant="h6"
                            fontWeight={800}
                        >
                            WCM Intelligence
                        </Typography>
                    </Stack>

                    <Button
                        color="inherit"
                        startIcon={<LogoutRounded />}
                        disabled={loggingOut}
                        onClick={() => void handleLogout()}
                    >
                        Sign out
                    </Button>
                </Stack>
            </Box>

            <Container maxWidth="lg" sx={{ py: 5 }}>
                <Stack spacing={3}>
                    <Box>
                        <Typography
                            variant="overline"
                            color="primary"
                            fontWeight={700}
                        >
                            Enterprise workspace
                        </Typography>

                        <Typography
                            variant="h4"
                            fontWeight={800}
                        >
                            Your warehouses
                        </Typography>

                        <Typography color="text.secondary">
                            Select a facility to open its
                            warehouse command center.
                        </Typography>
                    </Box>

                    <Card variant="outlined">
                        <CardContent>
                            <Typography color="text.secondary">
                                Accessible facilities
                            </Typography>

                            <Typography
                                variant="h3"
                                fontWeight={800}
                            >
                                {loading
                                    ? "—"
                                    : warehouses.length}
                            </Typography>

                            <Typography variant="body2">
                                {user?.email}
                            </Typography>
                        </CardContent>
                    </Card>

                    <Stack
                        direction={{ xs: "column", sm: "row" }}
                        spacing={2}
                    >
                        <TextField
                            label="Search warehouses"
                            value={search}
                            onChange={(e) =>
                                setSearch(e.target.value)
                            }
                            size="small"
                            fullWidth
                        />

                        <Button
                            variant="outlined"
                            startIcon={<RefreshRounded />}
                            onClick={refresh}
                            disabled={loading}
                        >
                            Refresh
                        </Button>

                        <Button
                            variant="contained"
                            startIcon={<AddRounded />}
                            onClick={() =>
                                navigate("/onboarding")
                            }
                            sx={{ whiteSpace: "nowrap" }}
                        >
                            New workspace
                        </Button>
                    </Stack>

                    {error && (
                        <Alert severity="error">
                            {error}
                        </Alert>
                    )}

                    {loading ? (
                        <Box
                            sx={{
                                display: "grid",
                                placeItems: "center",
                                py: 8,
                            }}
                        >
                            <CircularProgress />
                        </Box>
                    ) : warehouses.length === 0 && !error ? (
                        <Card variant="outlined">
                            <CardContent>
                                <Stack
                                    spacing={2}
                                    alignItems="center"
                                    sx={{ py: 5 }}
                                >
                                    <WarehouseRounded
                                        sx={{
                                            fontSize: 64,
                                            color: "primary.main",
                                        }}
                                    />

                                    <Typography variant="h5">
                                        Create your first warehouse
                                    </Typography>

                                    <Typography
                                        color="text.secondary"
                                        textAlign="center"
                                    >
                                        Set up your own workspace
                                        or ask your organization
                                        administrator for access.
                                    </Typography>

                                    <Button
                                        variant="contained"
                                        onClick={() =>
                                            navigate("/onboarding")
                                        }
                                    >
                                        Get started
                                    </Button>
                                </Stack>
                            </CardContent>
                        </Card>
                    ) : (
                        <Box
                            sx={{
                                display: "grid",
                                gridTemplateColumns: {
                                    xs: "1fr",
                                    sm: "repeat(2, 1fr)",
                                    lg: "repeat(3, 1fr)",
                                },
                                gap: 2,
                            }}
                        >
                            {filteredWarehouses.map(
                                (warehouse) => (
                                    <Card
                                        key={warehouse.id}
                                        variant="outlined"
                                        sx={{
                                            borderRadius: 3,
                                            transition:
                                                "box-shadow 150ms",
                                            "&:hover": {
                                                boxShadow: 4,
                                            },
                                        }}
                                    >
                                        <CardContent>
                                            <Stack spacing={2}>
                                                <Stack
                                                    direction="row"
                                                    justifyContent="space-between"
                                                >
                                                    <WarehouseRounded
                                                        color="primary"
                                                        sx={{ fontSize: 40 }}
                                                    />

                                                    <Chip
                                                        size="small"
                                                        label={
                                                            warehouse.enabled
                                                                ? "Active"
                                                                : "Disabled"
                                                        }
                                                        color={
                                                            warehouse.enabled
                                                                ? "success"
                                                                : "default"
                                                        }
                                                    />
                                                </Stack>

                                                <Typography
                                                    variant="h6"
                                                    fontWeight={800}
                                                >
                                                    {warehouse.name}
                                                </Typography>

                                                <Typography
                                                    color="text.secondary"
                                                >
                                                    {warehouse.code}
                                                </Typography>

                                                <Stack
                                                    direction="row"
                                                    spacing={1}
                                                    alignItems="center"
                                                >
                                                    <LocationOnRounded
                                                        fontSize="small"
                                                    />

                                                    <Typography variant="body2">
                                                        {[
                                                            warehouse.city,
                                                            warehouse.state,
                                                            warehouse.country,
                                                        ]
                                                            .filter(Boolean)
                                                            .join(", ") ||
                                                            "Location not configured"}
                                                    </Typography>
                                                </Stack>

                                                <Typography variant="body2">
                                                    Map:{" "}
                                                    {warehouse.map_width}
                                                    {" × "}
                                                    {warehouse.map_height}
                                                </Typography>

                                                <Button
                                                    variant="contained"
                                                    fullWidth
                                                    disabled={
                                                        !warehouse.enabled
                                                    }
                                                    endIcon={
                                                        <ArrowForwardRounded />
                                                    }
                                                    onClick={() =>
                                                        openWarehouse(
                                                            warehouse
                                                        )
                                                    }
                                                >
                                                    Open command center
                                                </Button>
                                            </Stack>
                                        </CardContent>
                                    </Card>
                                )
                            )}
                        </Box>
                    )}

                    {!loading &&
                        warehouses.length > 0 &&
                        filteredWarehouses.length === 0 && (
                            <Alert severity="info">
                                No matching warehouses.
                            </Alert>
                        )}
                </Stack>
            </Container>
        </Box>
    );
}