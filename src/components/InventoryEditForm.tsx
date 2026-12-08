import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Divider,
    LinearProgress,
    Paper,
    Stack,
    TextField,
    Typography,
    alpha,
    useTheme,
} from "@mui/material";

import {
    Inventory2Rounded,
    QrCode2Rounded,
    WarehouseRounded,
    CategoryRounded,
    NumbersRounded,
    CheckCircleOutlineRounded,
    WarningAmberRounded,
    RadioButtonUncheckedRounded,
    ShieldRounded,
    LockRounded,
    RefreshRounded,
    InfoOutlined,
} from "@mui/icons-material";

import {
    useForm,
    FormProvider,
    useWatch,
} from "react-hook-form";

import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

import {
    inventoriesAtom,
    materialsAtom,
    supplersAtom,
    shelvesAtom,
} from "../store";

import {
    useAtomValue,
    useStore,
} from "jotai";

import {
    forwardRef,
    useCallback,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import {
    createNew,
    type InventoryMapModel,
} from "../types/inventory";

import {
    generateBatchNo,
    generateLabelCode,
} from "../utils";

import { textFieldSlotProps } from "./props";
import { NumberField } from "./NumberField";
import { SupplierAutocomplete } from "./SupplierAutocomplete";
import { MaterialAutocomplete } from "./MaterialAutocomplete";


/* =========================================================
   WCM INTELLIGENCE
   INVENTORY CONFIGURATION CENTER
   ========================================================= */

const MAX_CODE_LENGTH = 50;
const MAX_BATCH_LENGTH = 6;
const MIN_QUANTITY = 1;
const MAX_QUANTITY = 999999;


/* =========================================================
   1. VALIDATION SCHEMA
   ========================================================= */

const schema = yup.object({
    code: yup
        .string()
        .trim()
        .required("An inventory label is required.")
        .max(
            MAX_CODE_LENGTH,
            "Inventory labels cannot exceed 50 characters."
        ),

    shelfCode: yup
        .string()
        .trim()
        .required("A rack code is required.")
        .max(
            MAX_CODE_LENGTH,
            "Rack codes cannot exceed 50 characters."
        ),

    supplierCode: yup
        .string()
        .trim()
        .required("Select a supplier.")
        .max(
            MAX_CODE_LENGTH,
            "Supplier codes cannot exceed 50 characters."
        ),

    materialCode: yup
        .string()
        .trim()
        .required("Select a material or SKU.")
        .max(
            MAX_CODE_LENGTH,
            "Material codes cannot exceed 50 characters."
        ),

    batchNo: yup
        .string()
        .trim()
        .required("A batch number is required.")
        .max(
            MAX_BATCH_LENGTH,
            "Batch numbers cannot exceed 6 characters."
        ),

    qty: yup
        .number()
        .typeError("Enter a valid inventory quantity.")
        .required("Inventory quantity is required.")
        .min(
            MIN_QUANTITY,
            "Quantity must be at least 1."
        )
        .max(
            MAX_QUANTITY,
            "Quantity cannot exceed 999,999."
        ),
}).required();

type FormValues = yup.InferType<typeof schema>;


/* =========================================================
   2. COMPONENT TYPES
   ========================================================= */

interface Props {
    inventory?: InventoryMapModel;
    shelfCode: string;
}

interface InventoryFormHandle {
    submit: () => Promise<boolean>;
}

type ValidationStatus =
    | "passed"
    | "failed"
    | "pending";

interface InventoryCheck {
    id: string;
    label: string;
    description: string;
    status: ValidationStatus;
}

interface InventoryValidation {
    valid: boolean;
    checks: InventoryCheck[];
    errors: string[];
}

interface CodeRecord {
    code: string;
}

interface SectionProps {
    title: string;
    description: string;
    icon: ReactNode;
    color: string;
    children: ReactNode;
}


/* =========================================================
   3. GENERAL UTILITIES
   ========================================================= */

function normalizeCode(value: unknown): string {
    if (value === null || value === undefined) {
        return "";
    }

    return String(value).trim();
}

function formatQuantity(value: unknown): string {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return "—";
    }

    const quantity = Number(value);

    if (!Number.isFinite(quantity)) {
        return "—";
    }

    return new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 6,
    }).format(quantity);
}

function getValidationStatus(
    ready: boolean,
    passed: boolean
): ValidationStatus {
    if (!ready) {
        return "pending";
    }

    return passed ? "passed" : "failed";
}

function getDefaultValues(
    shelfCode: string,
    inventory?: InventoryMapModel
): FormValues {
    return {
        code: inventory?.code ?? generateLabelCode(),
        shelfCode: inventory?.shelfCode ?? shelfCode,
        supplierCode: inventory?.supplierCode ?? "",
        materialCode: inventory?.materialCode ?? "",
        batchNo: inventory?.batchNo ?? generateBatchNo(),
        qty: inventory?.qty ?? 1,
    };
}


/* =========================================================
   4. INVENTORY VALIDATION ENGINE
   ========================================================= */

function validateInventory(
    data: FormValues,
    inventories: readonly InventoryMapModel[],
    shelves: readonly CodeRecord[],
    materials: readonly CodeRecord[],
    suppliers: readonly CodeRecord[],
    originalInventory?: InventoryMapModel
): InventoryValidation {
    const code = normalizeCode(data.code);
    const shelfCode = normalizeCode(data.shelfCode);
    const supplierCode = normalizeCode(data.supplierCode);
    const materialCode = normalizeCode(data.materialCode);
    const batchNo = normalizeCode(data.batchNo);
    const quantity = Number(data.qty);

    const duplicateInventory = inventories.find(
        (item) =>
            item.code === code &&
            item.code !== originalInventory?.code
    );

    const shelfExists = shelves.some(
        (item) => item.code === shelfCode
    );

    const supplierExists = suppliers.some(
        (item) => item.code === supplierCode
    );

    const materialExists = materials.some(
        (item) => item.code === materialCode
    );

    const validLabel =
        code.length > 0 &&
        code.length <= MAX_CODE_LENGTH &&
        !duplicateInventory;

    const validShelf =
        shelfCode.length > 0 &&
        shelfCode.length <= MAX_CODE_LENGTH &&
        shelfExists;

    const validSupplier =
        supplierCode.length > 0 &&
        supplierCode.length <= MAX_CODE_LENGTH &&
        supplierExists;

    const validMaterial =
        materialCode.length > 0 &&
        materialCode.length <= MAX_CODE_LENGTH &&
        materialExists;

    const validBatch =
        batchNo.length > 0 &&
        batchNo.length <= MAX_BATCH_LENGTH;

    const validQuantity =
        Number.isFinite(quantity) &&
        quantity >= MIN_QUANTITY &&
        quantity <= MAX_QUANTITY;

    const checks: InventoryCheck[] = [
        {
            id: "label",
            label: "Unique inventory label",
            description: duplicateInventory
                ? `Inventory label ${code} already exists.`
                : validLabel
                    ? "The inventory label is valid."
                    : "Enter a valid inventory label.",
            status: getValidationStatus(
                Boolean(code),
                validLabel
            ),
        },
        {
            id: "rack",
            label: "Valid rack assignment",
            description: shelfExists
                ? `Rack ${shelfCode} was found.`
                : "Select an existing warehouse rack.",
            status: getValidationStatus(
                Boolean(shelfCode),
                validShelf
            ),
        },
        {
            id: "supplier",
            label: "Recognized supplier",
            description: supplierExists
                ? `Supplier ${supplierCode} was found.`
                : "Select a recognized supplier.",
            status: getValidationStatus(
                Boolean(supplierCode),
                validSupplier
            ),
        },
        {
            id: "material",
            label: "Recognized material",
            description: materialExists
                ? `Material ${materialCode} was found.`
                : "Select a recognized material or SKU.",
            status: getValidationStatus(
                Boolean(materialCode),
                validMaterial
            ),
        },
        {
            id: "batch",
            label: "Valid batch number",
            description: validBatch
                ? "The batch number meets the current requirements."
                : "Enter a batch number of 1 to 6 characters.",
            status: getValidationStatus(
                Boolean(batchNo),
                validBatch
            ),
        },
        {
            id: "quantity",
            label: "Valid inventory quantity",
            description: validQuantity
                ? `${formatQuantity(quantity)} recorded quantity.`
                : "Enter a quantity between 1 and 999,999.",
            status: validQuantity ? "passed" : "failed",
        },
    ];

    return {
        valid: checks.every(
            (check) => check.status === "passed"
        ),

        checks,

        errors: checks
            .filter((check) => check.status === "failed")
            .map((check) => check.description),
    };
}


/* =========================================================
   5. REUSABLE FORM SECTION
   ========================================================= */

function FormSection({
    title,
    description,
    icon,
    color,
    children,
}: SectionProps) {
    return (
        <Paper
            variant="outlined"
            elevation={0}
            sx={{
                p: 2,
                borderRadius: 2.5,
                borderColor: alpha(color, 0.22),
                bgcolor: "background.paper",
            }}
        >
            <Stack spacing={1.75}>
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1.25}
                >
                    <Box
                        sx={{
                            width: 40,
                            height: 40,
                            flexShrink: 0,
                            display: "grid",
                            placeItems: "center",
                            borderRadius: 2,
                            color,
                            bgcolor: alpha(color, 0.1),
                        }}
                    >
                        {icon}
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                        <Typography
                            variant="subtitle2"
                            fontWeight={800}
                        >
                            {title}
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            {description}
                        </Typography>
                    </Box>
                </Stack>

                <Divider />

                {children}
            </Stack>
        </Paper>
    );
}


/* =========================================================
   6. VALIDATION CHECK COMPONENT
   ========================================================= */

function ValidationCheck({
    check,
}: {
    check: InventoryCheck;
}) {
    const theme = useTheme();

    const color =
        check.status === "passed"
            ? theme.palette.success.main
            : check.status === "failed"
                ? theme.palette.error.main
                : theme.palette.text.secondary;

    return (
        <Stack
            direction="row"
            alignItems="flex-start"
            spacing={1.25}
            sx={{
                p: 1,
                borderRadius: 2,
                bgcolor:
                    check.status === "failed"
                        ? alpha(color, 0.06)
                        : "transparent",
            }}
        >
            <Box
                sx={{
                    color,
                    display: "flex",
                    flexShrink: 0,
                    mt: 0.1,
                }}
            >
                {check.status === "passed" ? (
                    <CheckCircleOutlineRounded
                        fontSize="small"
                    />
                ) : check.status === "failed" ? (
                    <WarningAmberRounded
                        fontSize="small"
                    />
                ) : (
                    <RadioButtonUncheckedRounded
                        fontSize="small"
                    />
                )}
            </Box>

            <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                    variant="body2"
                    fontWeight={700}
                >
                    {check.label}
                </Typography>

                <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ overflowWrap: "anywhere" }}
                >
                    {check.description}
                </Typography>
            </Box>

            <Typography
                variant="caption"
                color={color}
                fontWeight={750}
                sx={{ flexShrink: 0 }}
            >
                {check.status === "passed"
                    ? "Passed"
                    : check.status === "failed"
                        ? "Failed"
                        : "Pending"}
            </Typography>
        </Stack>
    );
}


/* =========================================================
   7. MAIN INVENTORY FORM
   ========================================================= */

export const InventoryEditForm =
    forwardRef<InventoryFormHandle, Props>(
        function InventoryEditForm(props, ref) {
            const { shelfCode, inventory } = props;

            const theme = useTheme();
            const store = useStore();

            const darkMode =
                theme.palette.mode === "dark";

            const editing = inventory !== undefined;

            const inventories = useAtomValue(
                inventoriesAtom
            );

            const materials = useAtomValue(
                materialsAtom
            );

            const suppliers = useAtomValue(
                supplersAtom
            );

            const shelves = useAtomValue(
                shelvesAtom
            );

            const submissionLock = useRef(false);
            const savedRef = useRef(false);

            const [saved, setSaved] = useState(false);

            const [submissionError, setSubmissionError] =
                useState<string | null>(null);

            const [feedbackMessage, setFeedbackMessage] =
                useState<string | null>(null);

            const [initialValues] = useState(
                () => getDefaultValues(shelfCode, inventory)
            );


            /* =============================================
               8. ENTERPRISE COLOR SYSTEM
               ============================================= */

            const colors = {
                primary: darkMode
                    ? "#60A5FA"
                    : "#2563EB",

                material: darkMode
                    ? "#C4B5FD"
                    : "#7C3AED",

                success: darkMode
                    ? "#34D399"
                    : "#059669",

                warning: darkMode
                    ? "#FBBF24"
                    : "#B45309",

                error: darkMode
                    ? "#F87171"
                    : "#DC2626",

                background: darkMode
                    ? "#0B1220"
                    : "#F8FAFC",
            };


            /* =============================================
               9. REACT HOOK FORM
               ============================================= */

            const methods = useForm<FormValues>({
                resolver: yupResolver(schema),
                mode: "onChange",
                reValidateMode: "onChange",
                defaultValues: initialValues,
            });

            const {
                register,
                control,
                handleSubmit,
                setValue,
                setError,
                clearErrors,
                formState: {
                    errors,
                    isSubmitting,
                    isDirty,
                },
            } = methods;


            /* =============================================
               10. LIVE FORM VALUES
               ============================================= */

            const watchedValues = useWatch({
                control,
            });

            const currentValues: FormValues = {
                code: editing
                    ? initialValues.code
                    : watchedValues.code ?? "",

                shelfCode: editing
                    ? watchedValues.shelfCode ?? ""
                    : initialValues.shelfCode,

                supplierCode:
                    watchedValues.supplierCode ?? "",

                materialCode:
                    watchedValues.materialCode ?? "",

                batchNo:
                    watchedValues.batchNo ?? "",

                qty:
                    watchedValues.qty ?? 0,
            };

            const currentQuantity =
                Number(currentValues.qty);

            const originalQuantity =
                Number(inventory?.qty ?? 0);

            const quantityDifference =
                currentQuantity - originalQuantity;

            const validQuantityDifference =
                Number.isFinite(quantityDifference);

            const busy = isSubmitting || saved;


            /* =============================================
               11. LIVE INVENTORY VALIDATION
               ============================================= */

            const validation = useMemo(
                () =>
                    validateInventory(
                        {
                            code: currentValues.code,
                            shelfCode: currentValues.shelfCode,
                            supplierCode: currentValues.supplierCode,
                            materialCode: currentValues.materialCode,
                            batchNo: currentValues.batchNo,
                            qty: currentValues.qty,
                        },
                        inventories,
                        shelves,
                        materials,
                        suppliers,
                        inventory
                    ),
                [
                    currentValues.code,
                    currentValues.shelfCode,
                    currentValues.supplierCode,
                    currentValues.materialCode,
                    currentValues.batchNo,
                    currentValues.qty,
                    inventories,
                    shelves,
                    materials,
                    suppliers,
                    inventory,
                ]
            );

            const passedChecks = validation.checks.filter(
                (check) => check.status === "passed"
            ).length;

            const failedChecks = validation.checks.filter(
                (check) => check.status === "failed"
            ).length;

            const totalChecks = validation.checks.length;

            const validationProgress =
                totalChecks > 0
                    ? Math.round(
                        (passedChecks / totalChecks) * 100
                    )
                    : 0;

            const readinessColor =
                saved || validation.valid
                    ? colors.success
                    : failedChecks > 0
                        ? colors.error
                        : colors.warning;


            /* =============================================
               12. RACK INVENTORY SUMMARY

               Counts existing records assigned to the
               currently selected rack.
               ============================================= */

            const rackInventoryCount = useMemo(
                () =>
                    inventories.filter(
                        (item) =>
                            item.shelfCode ===
                            currentValues.shelfCode
                    ).length,
                [
                    inventories,
                    currentValues.shelfCode,
                ]
            );


            /* =============================================
               13. GENERATE UNIQUE INVENTORY LABEL
               ============================================= */

            const handleGenerateLabel = () => {
                if (
                    editing ||
                    submissionLock.current ||
                    savedRef.current
                ) {
                    return;
                }

                const existingInventories =
                    store.get(inventoriesAtom);

                const existingCodes = new Set(
                    existingInventories.map(
                        (item) => item.code
                    )
                );

                let nextCode = "";

                for (
                    let attempt = 0;
                    attempt < 20;
                    attempt += 1
                ) {
                    const candidate = normalizeCode(
                        generateLabelCode()
                    );

                    if (
                        candidate &&
                        candidate.length <= MAX_CODE_LENGTH &&
                        !existingCodes.has(candidate)
                    ) {
                        nextCode = candidate;
                        break;
                    }
                }

                if (!nextCode) {
                    setSubmissionError(
                        "Unable to generate a unique inventory label. Enter a label manually."
                    );

                    return;
                }

                setValue("code", nextCode, {
                    shouldValidate: true,
                    shouldDirty: true,
                    shouldTouch: true,
                });

                setSubmissionError(null);

                setFeedbackMessage(
                    "A new inventory label has been generated."
                );
            };


            /* =============================================
               14. GENERATE BATCH NUMBER
               ============================================= */

            const handleGenerateBatch = () => {
                if (
                    submissionLock.current ||
                    savedRef.current
                ) {
                    return;
                }

                const nextBatch = normalizeCode(
                    generateBatchNo()
                );

                if (
                    !nextBatch ||
                    nextBatch.length > MAX_BATCH_LENGTH
                ) {
                    setSubmissionError(
                        "The generated batch number does not meet the current requirements."
                    );

                    return;
                }

                setValue("batchNo", nextBatch, {
                    shouldValidate: true,
                    shouldDirty: true,
                    shouldTouch: true,
                });

                setSubmissionError(null);

                setFeedbackMessage(
                    "A batch number has been generated."
                );
            };


            /* =============================================
               15. SAFE INVENTORY SAVE

               Read the latest warehouse data immediately
               before creating or updating inventory.
               ============================================= */

            const saveInventory = useCallback(
                async (
                    data: FormValues
                ): Promise<boolean> => {
                    const finalData: FormValues = {
                        code: normalizeCode(
                            inventory
                                ? initialValues.code
                                : data.code
                        ),

                        shelfCode: normalizeCode(
                            inventory
                                ? data.shelfCode
                                : initialValues.shelfCode
                        ),

                        supplierCode: normalizeCode(
                            data.supplierCode
                        ),

                        materialCode: normalizeCode(
                            data.materialCode
                        ),

                        batchNo: normalizeCode(
                            data.batchNo
                        ),

                        qty: Number(data.qty),
                    };

                    const latestInventories =
                        store.get(inventoriesAtom);

                    const latestShelves =
                        store.get(shelvesAtom);

                    const latestMaterials =
                        store.get(materialsAtom);

                    const latestSuppliers =
                        store.get(supplersAtom);


                    /* Revalidate the latest data */

                    const latestValidation =
                        validateInventory(
                            finalData,
                            latestInventories,
                            latestShelves,
                            latestMaterials,
                            latestSuppliers,
                            inventory
                        );

                    if (!latestValidation.valid) {
                        const message =
                            latestValidation.errors[0] ??
                            "Complete all inventory requirements before saving.";

                        setSubmissionError(message);

                        setError("root", {
                            type: "inventory-validation",
                            message,
                        });

                        return false;
                    }


                    /* Verify that edited inventory still exists */

                    const existingInventory = inventory
                        ? latestInventories.find(
                            (item) =>
                                item.code === inventory.code
                        )
                        : undefined;

                    if (inventory && !existingInventory) {
                        setSubmissionError(
                            "This inventory record no longer exists. Reopen the inventory list and try again."
                        );

                        return false;
                    }


                    /* Preserve the existing inventory factory */

                    const generatedItem = createNew(
                        finalData.code,
                        finalData.shelfCode,
                        finalData.supplierCode,
                        finalData.materialCode,
                        finalData.batchNo,
                        finalData.qty,
                        latestMaterials,
                        latestSuppliers
                    );

                    if (!generatedItem) {
                        setSubmissionError(
                            "The inventory record could not be generated."
                        );

                        return false;
                    }


                    /* Preserve existing inventory status */

                    const item: InventoryMapModel =
                        existingInventory
                            ? {
                                ...existingInventory,
                                ...generatedItem,
                                status: existingInventory.status,
                            }
                            : generatedItem;


                    /* Update only the affected record */

                    store.set(
                        inventoriesAtom,
                        (previousInventories) => {
                            if (inventory) {
                                return previousInventories.map(
                                    (record) =>
                                        record.code === inventory.code
                                            ? item
                                            : record
                                );
                            }

                            return [
                                ...previousInventories,
                                item,
                            ];
                        }
                    );

                    savedRef.current = true;
                    setSaved(true);

                    return true;
                },
                [
                    inventory,
                    initialValues.code,
                    initialValues.shelfCode,
                    store,
                    setError,
                ]
            );


            /* =============================================
               16. SAFE IMPERATIVE SUBMISSION

               Return true only when inventory was added
               or updated successfully in the store.
               ============================================= */

            const submitForm = useCallback(
                async (): Promise<boolean> => {
                    if (
                        submissionLock.current ||
                        savedRef.current
                    ) {
                        return false;
                    }

                    submissionLock.current = true;

                    setSubmissionError(null);
                    clearErrors("root");

                    let success = false;

                    try {
                        /*
                         * Preserve locked fields before
                         * running form validation.
                         */

                        if (inventory) {
                            setValue(
                                "code",
                                initialValues.code,
                                {
                                    shouldValidate: false,
                                }
                            );
                        } else {
                            setValue(
                                "shelfCode",
                                initialValues.shelfCode,
                                {
                                    shouldValidate: false,
                                }
                            );
                        }

                        await handleSubmit(
                            async (data) => {
                                success =
                                    await saveInventory(data);
                            },

                            () => {
                                setSubmissionError(
                                    "Review the required inventory fields and correct any validation errors."
                                );

                                success = false;
                            }
                        )();

                        return success;

                    } catch (error) {
                        console.error(
                            "[WCM Intelligence] Inventory save failed.",
                            error
                        );

                        setSubmissionError(
                            error instanceof Error
                                ? error.message
                                : "An unexpected inventory error occurred."
                        );

                        return false;

                    } finally {
                        submissionLock.current = false;
                    }
                },
                [
                    inventory,
                    initialValues.code,
                    initialValues.shelfCode,
                    clearErrors,
                    setValue,
                    handleSubmit,
                    saveInventory,
                ]
            );


            /* =============================================
               17. PRESERVE PARENT DIALOG CONTRACT
               ============================================= */

            useImperativeHandle(
                ref,
                () => ({
                    submit: submitForm,
                }),
                [submitForm]
            );


            /* =============================================
               18. MAIN INVENTORY INTERFACE
               ============================================= */

            return (
                <FormProvider {...methods}>
                    <Box
                        component="form"
                        noValidate
                        aria-busy={isSubmitting}
                        onSubmit={(event) => {
                            /*
                             * The parent dialog owns the
                             * submit-and-close workflow.
                             */
                            event.preventDefault();
                        }}
                    >
                        <Stack spacing={2.25}>

                            {/* CONFIGURATION HEADER */}

                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1.25}
                            >
                                <Box
                                    sx={{
                                        width: 46,
                                        height: 46,
                                        display: "grid",
                                        placeItems: "center",
                                        flexShrink: 0,
                                        borderRadius: 2.5,
                                        color: colors.primary,
                                        bgcolor: alpha(
                                            colors.primary,
                                            0.1
                                        ),
                                    }}
                                >
                                    <Inventory2Rounded />
                                </Box>

                                <Box
                                    sx={{
                                        flex: 1,
                                        minWidth: 0,
                                    }}
                                >
                                    <Typography
                                        variant="subtitle1"
                                        fontWeight={800}
                                    >
                                        Inventory Configuration
                                    </Typography>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {editing
                                            ? "Update an existing warehouse inventory record."
                                            : "Register inventory against a warehouse rack."}
                                    </Typography>
                                </Box>

                                <Chip
                                    size="small"
                                    label={
                                        editing
                                            ? "Edit mode"
                                            : "New inventory"
                                    }
                                    color={
                                        editing
                                            ? "warning"
                                            : "primary"
                                    }
                                    variant="outlined"
                                />
                            </Stack>


                            {/* FEEDBACK MESSAGE */}

                            {feedbackMessage && (
                                <Alert
                                    severity="info"
                                    variant="outlined"
                                    onClose={() => {
                                        setFeedbackMessage(null);
                                    }}
                                    sx={{ borderRadius: 2 }}
                                >
                                    {feedbackMessage}
                                </Alert>
                            )}


                            {/* INVENTORY IDENTIFICATION */}

                            <FormSection
                                title="Inventory identification"
                                description="Label, rack assignment and batch information"
                                icon={<QrCode2Rounded />}
                                color={colors.primary}
                            >
                                <Stack spacing={1.5}>

                                    {/* INVENTORY LABEL */}

                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        gap={1}
                                    >
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            fontWeight={700}
                                        >
                                            Inventory label
                                        </Typography>

                                        {editing ? (
                                            <Chip
                                                size="small"
                                                icon={<LockRounded />}
                                                label="Locked"
                                            />
                                        ) : (
                                            <Button
                                                size="small"
                                                disabled={busy}
                                                startIcon={
                                                    <RefreshRounded />
                                                }
                                                onClick={
                                                    handleGenerateLabel
                                                }
                                                sx={{
                                                    textTransform: "none",
                                                }}
                                            >
                                                Generate label
                                            </Button>
                                        )}
                                    </Stack>

                                    <TextField
                                        label="Inventory label"
                                        variant="outlined"
                                        size="small"
                                        disabled={editing || busy}
                                        slotProps={textFieldSlotProps}
                                        fullWidth
                                        required
                                        error={Boolean(errors.code)}
                                        helperText={
                                            errors.code?.message ??
                                            "Unique inventory identification code."
                                        }
                                        {...register("code")}
                                    />


                                    {/* RACK ASSIGNMENT */}

                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={0.75}
                                    >
                                        <WarehouseRounded
                                            sx={{
                                                fontSize: 18,
                                                color: colors.primary,
                                            }}
                                        />

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            fontWeight={700}
                                        >
                                            Rack assignment
                                        </Typography>

                                        {!editing && (
                                            <Chip
                                                size="small"
                                                icon={<LockRounded />}
                                                label="Preselected"
                                            />
                                        )}
                                    </Stack>

                                    <TextField
                                        label="Rack code"
                                        variant="outlined"
                                        size="small"
                                        disabled={!editing || busy}
                                        slotProps={textFieldSlotProps}
                                        fullWidth
                                        required
                                        error={
                                            Boolean(errors.shelfCode)
                                        }
                                        helperText={
                                            errors.shelfCode?.message ??
                                            "Rack associated with this inventory."
                                        }
                                        {...register("shelfCode")}
                                    />

                                    {currentValues.shelfCode && (
                                        <Paper
                                            variant="outlined"
                                            elevation={0}
                                            sx={{
                                                p: 1.25,
                                                borderRadius: 2,
                                                bgcolor: alpha(
                                                    colors.primary,
                                                    0.04
                                                ),
                                            }}
                                        >
                                            <Stack
                                                direction="row"
                                                justifyContent="space-between"
                                                alignItems="center"
                                                spacing={1}
                                            >
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    Existing inventory
                                                    records on rack
                                                </Typography>

                                                <Typography
                                                    variant="body2"
                                                    fontWeight={800}
                                                    color={colors.primary}
                                                >
                                                    {rackInventoryCount}
                                                </Typography>
                                            </Stack>
                                        </Paper>
                                    )}


                                    {/* BATCH NUMBER */}

                                    <Stack
                                        direction="row"
                                        justifyContent="space-between"
                                        alignItems="center"
                                    >
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            fontWeight={700}
                                        >
                                            Batch identification
                                        </Typography>

                                        <Button
                                            size="small"
                                            disabled={busy}
                                            startIcon={
                                                <RefreshRounded />
                                            }
                                            onClick={
                                                handleGenerateBatch
                                            }
                                            sx={{
                                                textTransform: "none",
                                            }}
                                        >
                                            Generate batch
                                        </Button>
                                    </Stack>

                                    <TextField
                                        label="Batch number"
                                        variant="outlined"
                                        size="small"
                                        disabled={busy}
                                        slotProps={textFieldSlotProps}
                                        fullWidth
                                        required
                                        error={Boolean(errors.batchNo)}
                                        helperText={
                                            errors.batchNo?.message ??
                                            "Maximum 6 characters."
                                        }
                                        {...register("batchNo")}
                                    />
                                </Stack>
                            </FormSection>


                            {/* PRODUCT INFORMATION */}

                            <FormSection
                                title="Product information"
                                description="Supplier and material master data"
                                icon={<CategoryRounded />}
                                color={colors.material}
                            >
                                <Box
                                    component="fieldset"
                                    disabled={busy}
                                    sx={{
                                        border: 0,
                                        p: 0,
                                        m: 0,
                                        minWidth: 0,
                                    }}
                                >
                                    <Stack spacing={1.75}>
                                        <SupplierAutocomplete
                                            label="Supplier"
                                            required
                                        />

                                        <MaterialAutocomplete
                                            label="Material / SKU"
                                            required
                                        />
                                    </Stack>
                                </Box>

                                <Box
                                    sx={{
                                        display: "grid",
                                        gridTemplateColumns:
                                            "repeat(2, minmax(0, 1fr))",
                                        gap: 1,
                                    }}
                                >
                                    <Paper
                                        variant="outlined"
                                        elevation={0}
                                        sx={{
                                            p: 1.25,
                                            borderRadius: 2,
                                            minWidth: 0,
                                        }}
                                    >
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            Supplier code
                                        </Typography>

                                        <Typography
                                            variant="body2"
                                            fontWeight={750}
                                            sx={{
                                                overflowWrap: "anywhere",
                                            }}
                                        >
                                            {currentValues.supplierCode ||
                                                "Not selected"}
                                        </Typography>
                                    </Paper>

                                    <Paper
                                        variant="outlined"
                                        elevation={0}
                                        sx={{
                                            p: 1.25,
                                            borderRadius: 2,
                                            minWidth: 0,
                                        }}
                                    >
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            Material code
                                        </Typography>

                                        <Typography
                                            variant="body2"
                                            fontWeight={750}
                                            sx={{
                                                overflowWrap: "anywhere",
                                            }}
                                        >
                                            {currentValues.materialCode ||
                                                "Not selected"}
                                        </Typography>
                                    </Paper>
                                </Box>
                            </FormSection>


                            {/* INVENTORY QUANTITY */}

                            <FormSection
                                title="Inventory quantity"
                                description="Record the inventory quantity associated with this label"
                                icon={<NumbersRounded />}
                                color={colors.success}
                            >
                                <Box
                                    component="fieldset"
                                    disabled={busy}
                                    sx={{
                                        border: 0,
                                        p: 0,
                                        m: 0,
                                        minWidth: 0,
                                    }}
                                >
                                    <NumberField
                                        label="Quantity"
                                        size="small"
                                        fullWidth
                                        required
                                        error={Boolean(errors.qty)}
                                        helperText={
                                            errors.qty?.message ??
                                            "Allowed range: 1 to 999,999."
                                        }
                                        min={MIN_QUANTITY}
                                        max={MAX_QUANTITY}
                                        defaultValue={initialValues.qty}
                                        onValueChange={(value) => {
                                            if (
                                                submissionLock.current ||
                                                savedRef.current
                                            ) {
                                                return;
                                            }

                                            setValue(
                                                "qty",
                                                value ?? 0,
                                                {
                                                    shouldValidate: true,
                                                    shouldDirty: true,
                                                    shouldTouch: true,
                                                }
                                            );

                                            setSubmissionError(null);
                                        }}
                                    />
                                </Box>

                                <Paper
                                    variant="outlined"
                                    elevation={0}
                                    sx={{
                                        p: 2,
                                        borderRadius: 2.5,
                                        textAlign: "center",
                                        bgcolor: alpha(
                                            colors.success,
                                            0.055
                                        ),
                                        borderColor: alpha(
                                            colors.success,
                                            0.25
                                        ),
                                    }}
                                >
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                        fontWeight={700}
                                    >
                                        {editing
                                            ? "Updated quantity"
                                            : "New inventory quantity"}
                                    </Typography>

                                    <Typography
                                        variant="h4"
                                        fontWeight={850}
                                        color={colors.success}
                                        sx={{
                                            fontVariantNumeric:
                                                "tabular-nums",
                                        }}
                                    >
                                        {formatQuantity(
                                            currentQuantity
                                        )}
                                    </Typography>
                                </Paper>

                                {editing && (
                                    <Stack spacing={1}>
                                        <Stack
                                            direction="row"
                                            justifyContent="space-between"
                                            alignItems="center"
                                        >
                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                            >
                                                Previous quantity
                                            </Typography>

                                            <Typography
                                                variant="body2"
                                                fontWeight={750}
                                            >
                                                {formatQuantity(
                                                    originalQuantity
                                                )}
                                            </Typography>
                                        </Stack>

                                        <Divider />

                                        <Stack
                                            direction="row"
                                            justifyContent="space-between"
                                            alignItems="center"
                                        >
                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                            >
                                                Quantity adjustment
                                            </Typography>

                                            <Typography
                                                variant="body2"
                                                fontWeight={800}
                                                color={
                                                    quantityDifference > 0
                                                        ? colors.success
                                                        : quantityDifference < 0
                                                            ? colors.warning
                                                            : "text.secondary"
                                                }
                                            >
                                                {validQuantityDifference
                                                    ? `${
                                                        quantityDifference > 0
                                                            ? "+"
                                                            : ""
                                                    }${formatQuantity(
                                                        quantityDifference
                                                    )}`
                                                    : "—"}
                                            </Typography>
                                        </Stack>
                                    </Stack>
                                )}

                                {editing &&
                                    quantityDifference !== 0 &&
                                    validQuantityDifference && (
                                        <Alert
                                            severity="warning"
                                            variant="outlined"
                                            sx={{ borderRadius: 2 }}
                                        >
                                            Verify the physical inventory
                                            count before saving this
                                            quantity adjustment.
                                        </Alert>
                                    )}
                            </FormSection>


                            {/* INVENTORY VALIDATION */}

                            <FormSection
                                title="Inventory validation"
                                description="Data integrity and inventory readiness checks"
                                icon={<ShieldRounded />}
                                color={readinessColor}
                            >
                                <Stack spacing={1.5}>
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                    >
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            fontWeight={700}
                                        >
                                            Validation progress
                                        </Typography>

                                        <Chip
                                            size="small"
                                            label={
                                                `${passedChecks}/${totalChecks} passed`
                                            }
                                            sx={{
                                                color: readinessColor,
                                                bgcolor: alpha(
                                                    readinessColor,
                                                    0.1
                                                ),
                                                fontWeight: 750,
                                            }}
                                        />
                                    </Stack>

                                    <LinearProgress
                                        variant="determinate"
                                        value={validationProgress}
                                        aria-label="Inventory validation progress"
                                        sx={{
                                            height: 7,
                                            borderRadius: 10,
                                            bgcolor: alpha(
                                                readinessColor,
                                                0.12
                                            ),

                                            "& .MuiLinearProgress-bar": {
                                                bgcolor: readinessColor,
                                                borderRadius: 10,
                                            },
                                        }}
                                    />

                                    <Stack spacing={0.25}>
                                        {validation.checks.map(
                                            (check) => (
                                                <ValidationCheck
                                                    key={check.id}
                                                    check={check}
                                                />
                                            )
                                        )}
                                    </Stack>
                                </Stack>
                            </FormSection>


                            {/* SUBMISSION ERRORS */}

                            {submissionError && (
                                <Alert
                                    severity="error"
                                    variant="outlined"
                                    onClose={() => {
                                        setSubmissionError(null);
                                        clearErrors("root");
                                    }}
                                    sx={{ borderRadius: 2.5 }}
                                >
                                    <Typography
                                        variant="body2"
                                        fontWeight={750}
                                    >
                                        Inventory save blocked
                                    </Typography>

                                    <Typography variant="caption">
                                        {submissionError}
                                    </Typography>
                                </Alert>
                            )}


                            {/* SAVE PROGRESS */}

                            {isSubmitting && (
                                <Paper
                                    variant="outlined"
                                    elevation={0}
                                    role="status"
                                    sx={{
                                        p: 1.75,
                                        borderRadius: 2.5,
                                        bgcolor: alpha(
                                            colors.primary,
                                            0.04
                                        ),
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={1.5}
                                    >
                                        <CircularProgress
                                            size={23}
                                        />

                                        <Box>
                                            <Typography
                                                variant="body2"
                                                fontWeight={750}
                                            >
                                                Saving inventory
                                            </Typography>

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                Validating current
                                                warehouse records.
                                            </Typography>
                                        </Box>
                                    </Stack>
                                </Paper>
                            )}


                            {/* INVENTORY READINESS */}

                            {!isSubmitting && (
                                <Alert
                                    severity={
                                        saved || validation.valid
                                            ? "success"
                                            : failedChecks > 0
                                                ? "error"
                                                : "warning"
                                    }
                                    variant="outlined"
                                    sx={{ borderRadius: 2.5 }}
                                >
                                    <Typography
                                        variant="body2"
                                        fontWeight={800}
                                    >
                                        {saved
                                            ? "Inventory saved"
                                            : validation.valid
                                                ? "Ready to save inventory"
                                                : failedChecks > 0
                                                    ? "Inventory requirements not met"
                                                    : "Inventory configuration incomplete"}
                                    </Typography>

                                    <Typography variant="caption">
                                        {saved
                                            ? "The inventory record has been updated in the current warehouse store."
                                            : validation.valid
                                                ? "All implemented inventory checks passed. Review the record before saving."
                                                : "Complete the required fields and resolve any failed validation checks."}
                                    </Typography>
                                </Alert>
                            )}


                            {/* FORM STATUS FOOTER */}

                            <Paper
                                variant="outlined"
                                elevation={0}
                                sx={{
                                    p: 1.25,
                                    borderRadius: 2,
                                    bgcolor: colors.background,
                                }}
                            >
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    flexWrap="wrap"
                                    gap={1}
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        spacing={0.75}
                                    >
                                        <Box
                                            sx={{
                                                width: 8,
                                                height: 8,
                                                borderRadius: "50%",
                                                bgcolor: saved
                                                    ? colors.success
                                                    : isDirty
                                                        ? colors.warning
                                                        : "text.disabled",
                                            }}
                                        />

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {saved
                                                ? "Saved"
                                                : isDirty
                                                    ? "Unsaved changes"
                                                    : "No changes made"}
                                        </Typography>
                                    </Stack>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {editing
                                            ? "Inventory update"
                                            : "Inventory registration"}
                                    </Typography>
                                </Stack>
                            </Paper>


                            {/* OPERATIONAL NOTICE */}

                            <Stack
                                direction="row"
                                alignItems="flex-start"
                                spacing={0.75}
                            >
                                <InfoOutlined
                                    sx={{
                                        fontSize: 17,
                                        color: "text.secondary",
                                        mt: 0.15,
                                    }}
                                />

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Inventory changes update the
                                    current warehouse data store.
                                    Verify physical quantities,
                                    rack assignments and applicable
                                    warehouse procedures before saving.
                                </Typography>
                            </Stack>

                        </Stack>
                    </Box>
                </FormProvider>
            );
        }
    );