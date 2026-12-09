import {
    Box,
    Paper,
    Stack,
    Typography,
} from "@mui/material";

import WarehouseRounded from
    "@mui/icons-material/WarehouseRounded";

import type { ReactNode } from "react";

export function AuthLayout({
    title,
    subtitle,
    children,
}: {
    title: string;
    subtitle: string;
    children: ReactNode;
}) {
    return (
        <Box
            sx={{
                minHeight: "100dvh",
                display: "grid",
                placeItems: "center",
                p: 2,
                background:
                    "radial-gradient(ellipse at top, #1E3A5F, #0F172A 70%)",
            }}
        >
            <Paper
                elevation={12}
                sx={{
                    width: "100%",
                    maxWidth: 460,
                    p: { xs: 3, sm: 5 },
                    borderRadius: 4,
                }}
            >
                <Stack spacing={3}>
                    <Stack
                        direction="row"
                        spacing={1.5}
                        alignItems="center"
                    >
                        <Box
                            sx={{
                                bgcolor: "#2563EB",
                                color: "#FFFFFF",
                                p: 1.5,
                                borderRadius: 3,
                                display: "flex",
                            }}
                        >
                            <WarehouseRounded />
                        </Box>

                        <Box>
                            <Typography
                                variant="h6"
                                fontWeight={800}
                            >
                                WCM Intelligence
                            </Typography>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                Warehouse Command Center
                            </Typography>
                        </Box>
                    </Stack>

                    <Box>
                        <Typography
                            variant="h4"
                            fontWeight={800}
                            gutterBottom
                        >
                            {title}
                        </Typography>

                        <Typography color="text.secondary">
                            {subtitle}
                        </Typography>
                    </Box>

                    {children}

                    <Typography
                        variant="caption"
                        color="text.secondary"
                        textAlign="center"
                    >
                        © {new Date().getFullYear()} WCM Intelligence
                        · Secure warehouse workspace
                    </Typography>
                </Stack>
            </Paper>
        </Box>
    );
}