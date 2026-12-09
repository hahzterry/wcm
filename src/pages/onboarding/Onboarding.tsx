import { useState, type FormEvent } from "react";

import {
    Alert,
    Button,
    Chip,
    Divider,
    Stack,
    TextField,
    Typography,
} from "@mui/material";

import { useNavigate } from "react-router";

import BusinessRounded from "@mui/icons-material/BusinessRounded";
import WarehouseRounded from "@mui/icons-material/WarehouseRounded";

import { supabase } from "../../lib/supabase";
import { useAuth } from "../../auth/useAuth";
import { AuthLayout } from "../auth/AuthLayout";

export default function Onboarding() {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [companyName, setCompanyName] = useState("");
    const [warehouseName, setWarehouseName] = useState("");
    const [warehouseCode, setWarehouseCode] =
        useState("WH-001");

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();

        if (busy || !user) return;

        setError("");

        if (
            !companyName.trim() ||
            !warehouseName.trim() ||
            !warehouseCode.trim()
        ) {
            setError("Complete all required fields.");
            return;
        }

        setBusy(true);

        try {
            const { error } = await supabase.rpc(
                "create_workspace",
                {
                    p_organization_name: companyName.trim(),
                    p_warehouse_name: warehouseName.trim(),
                    p_warehouse_code:
                        warehouseCode.trim().toUpperCase(),
                }
            );

            if (error) throw error;

            navigate("/warehouses", {
                replace: true,
            });
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to create workspace."
            );
        } finally {
            setBusy(false);
        }
    }

    return (
        <AuthLayout
            title="Create your workspace"
            subtitle="Configure your organization and first warehouse facility."
        >
            <Stack
                component="form"
                spacing={2.5}
                onSubmit={handleSubmit}
            >
                <Chip
                    label="Workspace setup"
                    color="primary"
                    sx={{ alignSelf: "flex-start" }}
                />

                {error && (
                    <Alert severity="error">
                        {error}
                    </Alert>
                )}

                <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                >
                    <BusinessRounded color="primary" />

                    <Typography fontWeight={700}>
                        Organization
                    </Typography>
                </Stack>

                <TextField
                    label="Company name"
                    placeholder="Example Logistics Inc."
                    value={companyName}
                    onChange={(e) =>
                        setCompanyName(e.target.value)
                    }
                    required
                    disabled={busy}
                    fullWidth
                />

                <Divider />

                <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                >
                    <WarehouseRounded color="primary" />

                    <Typography fontWeight={700}>
                        First warehouse
                    </Typography>
                </Stack>

                <TextField
                    label="Warehouse name"
                    placeholder="Atlanta Distribution Center"
                    value={warehouseName}
                    onChange={(e) =>
                        setWarehouseName(e.target.value)
                    }
                    required
                    disabled={busy}
                    fullWidth
                />

                <TextField
                    label="Warehouse code"
                    value={warehouseCode}
                    onChange={(e) =>
                        setWarehouseCode(
                            e.target.value.toUpperCase()
                        )
                    }
                    required
                    disabled={busy}
                    fullWidth
                    helperText="Unique identifier within your company."
                />

                <Alert severity="info">
                    You will become the owner of this organization.
                    Additional warehouses and team members can be
                    configured later.
                </Alert>

                <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={busy || !user}
                    sx={{ py: 1.5 }}
                >
                    {busy
                        ? "Creating workspace..."
                        : "Launch warehouse workspace"}
                </Button>

                <Button
                    disabled={busy}
                    onClick={() => navigate("/warehouses")}
                >
                    Back to warehouses
                </Button>
            </Stack>
        </AuthLayout>
    );
}
