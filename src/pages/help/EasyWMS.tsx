import {
    useMemo,
    useState,
    type ReactNode,
} from "react";

import {
    Accordion,
    AccordionDetails,
    AccordionSummary,
    Alert,
    Box,
    Button,
    Chip,
    Container,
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
    SchoolRounded,
    WarehouseRounded,
    SearchRounded,
    Inventory2Rounded,
    LocalShippingRounded,
    LocationOnRounded,
    MapRounded,
    VideocamRounded,
    SettingsRounded,
    MenuBookRounded,
    CheckCircleRounded,
    ExpandMoreRounded,
    ArrowForwardRounded,
    ArrowBackRounded,
    WarningAmberRounded,
    AnalyticsRounded,
    CableRounded,
    SecurityRounded,
    HelpOutlineRounded,
    QrCode2Rounded,
    AssignmentRounded,
    RestartAltRounded,
    CloudUploadRounded,
    LightbulbRounded,
    CloseRounded,
} from "@mui/icons-material";

import { useNavigate } from "react-router";


/* =========================================================
   VID WMS
   VID WMS LEARNING CENTER
   ========================================================= */

type Category =
    | "all"
    | "basics"
    | "operations"
    | "inventory"
    | "wcm"
    | "integrations"
    | "support";

interface Lesson {
    id: string;
    title: string;
    category: Exclude<Category, "all">;
    description: string;
    minutes: number;
    meaning: string;
    importance: string;
    steps: string[];
    example: string;
    tip: string;
}

interface IntegrationGuide {
    name: string;
    description: string;
    methods: string[];
    requirements: string[];
    steps: string[];
    example: string;
}

interface DictionaryTerm {
    term: string;
    fullName: string;
    definition: string;
    example: string;
}

interface QuizQuestion {
    question: string;
    answers: string[];
    correct: number;
    explanation: string;
}


/* =========================================================
   LEARNING CATEGORIES
   ========================================================= */

const categories: {
    id: Category;
    label: string;
    icon: ReactNode;
    color: string;
}[] = [
    {
        id: "all",
        label: "All lessons",
        icon: <SchoolRounded />,
        color: "#2563EB",
    },
    {
        id: "basics",
        label: "WMS basics",
        icon: <MenuBookRounded />,
        color: "#2563EB",
    },
    {
        id: "operations",
        label: "Warehouse operations",
        icon: <LocalShippingRounded />,
        color: "#D97706",
    },
    {
        id: "inventory",
        label: "Inventory",
        icon: <Inventory2Rounded />,
        color: "#059669",
    },
    {
        id: "wcm",
        label: "Using VID WMS",
        icon: <MapRounded />,
        color: "#7C3AED",
    },
    {
        id: "integrations",
        label: "WMS integrations",
        icon: <CableRounded />,
        color: "#0891B2",
    },
    {
        id: "support",
        label: "Help and support",
        icon: <HelpOutlineRounded />,
        color: "#64748B",
    },
];


/* =========================================================
   COMPLETE LEARNING LIBRARY
   ========================================================= */

const lessons: Lesson[] = [

    {
        id: "what-is-wms",
        title: "What is a WMS?",
        category: "basics",
        description:
            "Understand warehouse management in simple terms.",
        minutes: 3,
        meaning:
            "A Warehouse Management System, or WMS, is software that helps a warehouse keep track of products, storage locations, inventory and daily work.",
        importance:
            "Without a WMS, workers may not know where products are stored, how many are available or which orders need to be completed.",
        steps: [
            "Products arrive at the warehouse.",
            "The WMS records what arrived.",
            "Products are assigned to storage locations.",
            "Workers receive instructions to move or pick products.",
            "Inventory records are updated as work is completed.",
            "Orders are packed and shipped.",
        ],
        example:
            "A warehouse receives 100 pairs of shoes. The WMS records the shoes, their storage location and how many remain after customers place orders.",
        tip:
            "Think of a WMS as a digital organizer for everything happening inside a warehouse.",
    },

    {
        id: "warehouse-layout",
        title: "Understanding a warehouse layout",
        category: "basics",
        description:
            "Learn areas, aisles, racks, levels and bins.",
        minutes: 4,
        meaning:
            "A warehouse layout is a map showing where products, workers, equipment and storage locations are organized.",
        importance:
            "A clear layout helps workers find products faster and reduces unnecessary travel.",
        steps: [
            "Identify the receiving area.",
            "Identify the storage areas.",
            "Understand aisle numbering.",
            "Identify racks and storage positions.",
            "Understand storage levels.",
            "Locate packing and shipping areas.",
        ],
        example:
            "Location A-03-02 may represent Area A, Aisle 03 and Position 02. Every warehouse can use a different naming convention.",
        tip:
            "A location code works like a street address for inventory.",
    },

    {
        id: "warehouse-workflow",
        title: "How products move through a warehouse",
        category: "basics",
        description:
            "Understand the complete warehouse journey.",
        minutes: 4,
        meaning:
            "A warehouse workflow is the sequence of activities that moves products from arrival to customer delivery.",
        importance:
            "Understanding the complete process helps workers see how their individual tasks affect the entire operation.",
        steps: [
            "Receiving: accept incoming products.",
            "Inspection: check product condition and quantity.",
            "Putaway: move products into storage.",
            "Storage: maintain accurate inventory.",
            "Replenishment: refill picking locations.",
            "Picking: collect products for orders.",
            "Packing: prepare orders for shipment.",
            "Shipping: send orders to customers.",
        ],
        example:
            "A television arrives at receiving, is stored in a rack, picked when ordered, packed and shipped to a customer.",
        tip:
            "Every physical movement should have a corresponding authorized system transaction.",
    },

    {
        id: "warehouse-roles",
        title: "Who does what in a warehouse?",
        category: "basics",
        description:
            "Understand common warehouse jobs and responsibilities.",
        minutes: 3,
        meaning:
            "Warehouse operations involve workers, supervisors, inventory specialists, administrators and technical teams.",
        importance:
            "Clear responsibilities help prevent mistakes and unauthorized system changes.",
        steps: [
            "Receiving associates verify incoming products.",
            "Material handlers move products.",
            "Pickers collect products for orders.",
            "Packers prepare shipments.",
            "Inventory specialists investigate stock differences.",
            "Supervisors coordinate warehouse operations.",
            "WMS administrators maintain system configurations.",
        ],
        example:
            "A picker reports a missing product. An inventory specialist investigates it before an authorized inventory adjustment is made.",
        tip:
            "Only perform transactions that are part of your assigned role.",
    },

    {
        id: "receiving",
        title: "Receiving products",
        category: "operations",
        description:
            "Learn how products enter the warehouse.",
        minutes: 4,
        meaning:
            "Receiving is the process of accepting products delivered to a warehouse.",
        importance:
            "Accurate receiving prevents inventory shortages, overages and incorrect product records.",
        steps: [
            "Identify the incoming delivery.",
            "Check the purchase order or shipment notice.",
            "Count the products received.",
            "Inspect products for damage.",
            "Scan or record product identifiers.",
            "Confirm the receipt in the authorized WMS.",
            "Move products to the next approved area.",
        ],
        example:
            "A truck delivers 50 boxes. The receiving associate counts 48 boxes and reports a shortage of two.",
        tip:
            "Never confirm quantities that have not been physically verified according to your warehouse procedure.",
    },

    {
        id: "putaway",
        title: "Putaway",
        category: "operations",
        description:
            "Learn how products are moved into storage.",
        minutes: 3,
        meaning:
            "Putaway means moving received products from receiving or staging into an approved storage location.",
        importance:
            "Correct putaway helps prevent lost inventory and makes products easier to find.",
        steps: [
            "Identify the product or load.",
            "Review the assigned storage location.",
            "Check location availability.",
            "Move the product safely.",
            "Scan or confirm the destination.",
            "Complete the movement in the WMS.",
        ],
        example:
            "A pallet of shoes is moved from receiving to storage location A-01-04.",
        tip:
            "An empty location is not automatically suitable. Check capacity, compatibility and warehouse restrictions.",
    },

    {
        id: "replenishment",
        title: "Replenishment",
        category: "operations",
        description:
            "Learn how picking locations are restocked.",
        minutes: 3,
        meaning:
            "Replenishment moves inventory from reserve storage to locations where workers pick products.",
        importance:
            "It helps prevent picking delays caused by empty picking locations.",
        steps: [
            "Identify a picking location that needs stock.",
            "Review the replenishment task.",
            "Find the reserve inventory.",
            "Verify the product and quantity.",
            "Move the inventory to the picking location.",
            "Confirm the completed replenishment.",
        ],
        example:
            "A picking location has five shirts remaining. An authorized replenishment task moves another 30 shirts from reserve storage.",
        tip:
            "Replenishment does not increase total warehouse inventory. It changes where inventory is stored.",
    },

    {
        id: "picking",
        title: "Picking customer orders",
        category: "operations",
        description:
            "Learn how workers collect ordered products.",
        minutes: 4,
        meaning:
            "Picking is retrieving products from warehouse storage to fulfill an order.",
        importance:
            "Accurate picking helps customers receive the correct products and quantities.",
        steps: [
            "Open the assigned picking task.",
            "Travel to the specified location.",
            "Verify the location code.",
            "Verify the product identifier.",
            "Pick the requested quantity.",
            "Confirm the pick in the WMS.",
            "Move the products to the next process.",
        ],
        example:
            "An order requires three pairs of size 10 boots. The picker retrieves the correct SKU and quantity.",
        tip:
            "If the product is missing, follow the shortage procedure instead of confirming a false pick.",
    },

    {
        id: "packing",
        title: "Packing orders",
        category: "operations",
        description:
            "Prepare customer orders for shipment.",
        minutes: 3,
        meaning:
            "Packing means checking and placing picked products into suitable shipping containers.",
        importance:
            "Correct packing helps prevent damage and incorrect shipments.",
        steps: [
            "Identify the customer order.",
            "Verify all picked products.",
            "Select appropriate packaging.",
            "Pack products securely.",
            "Apply required shipping labels.",
            "Confirm packing completion.",
        ],
        example:
            "Two pairs of shoes are verified, packed into a shipping carton and labeled for delivery.",
        tip:
            "Follow product-specific packaging and handling requirements.",
    },

    {
        id: "shipping",
        title: "Shipping products",
        category: "operations",
        description:
            "Understand how orders leave the warehouse.",
        minutes: 3,
        meaning:
            "Shipping is the process of transferring completed orders to a carrier or outbound delivery operation.",
        importance:
            "Accurate shipping records help track orders and prevent incorrect deliveries.",
        steps: [
            "Verify the shipment.",
            "Move packages to the correct staging area.",
            "Confirm the carrier or outbound load.",
            "Check required shipping documentation.",
            "Load products according to procedure.",
            "Confirm shipment in the authorized system.",
        ],
        example:
            "Twenty completed orders are staged for a carrier and confirmed when the approved shipping process is complete.",
        tip:
            "Staged inventory is not necessarily shipped inventory.",
    },

    {
        id: "returns",
        title: "Processing returns",
        category: "operations",
        description:
            "Understand reverse logistics.",
        minutes: 3,
        meaning:
            "Returns processing handles products that customers or other facilities send back.",
        importance:
            "It prevents damaged or restricted products from being incorrectly returned to available inventory.",
        steps: [
            "Identify the return authorization.",
            "Verify the returned product.",
            "Inspect its condition.",
            "Record the reason for return.",
            "Determine the approved disposition.",
            "Update the WMS according to procedure.",
        ],
        example:
            "A customer returns damaged headphones. The product is placed in a designated inspection area rather than immediately returned to available stock.",
        tip:
            "Returned products may require inspection before they can be sold again.",
    },

    {
        id: "inventory",
        title: "Understanding inventory",
        category: "inventory",
        description:
            "Learn how warehouse stock is recorded.",
        minutes: 4,
        meaning:
            "Inventory is the products and materials a business holds in its warehouse.",
        importance:
            "Accurate inventory helps businesses fulfill orders and understand what products are available.",
        steps: [
            "Identify the SKU.",
            "Identify its storage location.",
            "Check the recorded quantity.",
            "Review the unit of measure.",
            "Check inventory status and restrictions.",
            "Investigate any difference between physical and recorded inventory.",
        ],
        example:
            "The system shows 100 units of a product, but a physical count finds 98. The difference requires investigation.",
        tip:
            "Recorded quantity and available-to-promise quantity are not always the same.",
    },

    {
        id: "sku-lpn",
        title: "Understanding SKUs, LPNs and batches",
        category: "inventory",
        description:
            "Learn the identifiers used to track products.",
        minutes: 4,
        meaning:
            "A SKU identifies a product type. An LPN identifies a handling unit, such as a pallet or carton. A batch identifies a group of products.",
        importance:
            "These identifiers help warehouses track products accurately and investigate problems.",
        steps: [
            "Use the SKU to identify the product.",
            "Use the LPN to identify the handling unit.",
            "Use the batch or lot to identify a product group.",
            "Verify the storage location.",
            "Confirm the quantity and unit of measure.",
        ],
        example:
            "SKU BOOT-10 identifies a size 10 boot. LPN-1001 identifies a pallet containing boots. LOT-2026 identifies a production batch.",
        tip:
            "A SKU is not the same thing as an individual inventory label.",
    },

    {
        id: "cycle-counting",
        title: "Cycle counting",
        category: "inventory",
        description:
            "Verify physical inventory without counting everything.",
        minutes: 4,
        meaning:
            "Cycle counting is regularly counting selected products or storage locations to verify inventory accuracy.",
        importance:
            "It helps identify missing products, incorrect quantities and transaction errors.",
        steps: [
            "Open the assigned count task.",
            "Verify the storage location.",
            "Physically count the products.",
            "Record the count.",
            "Investigate any differences.",
            "Obtain required approval for adjustments.",
        ],
        example:
            "Location B-02-01 should contain 40 units. A worker counts 38 and submits the discrepancy for review.",
        tip:
            "Do not change the recorded quantity simply to make a discrepancy disappear.",
    },

    {
        id: "inventory-status",
        title: "Inventory status and restrictions",
        category: "inventory",
        description:
            "Understand available, held and restricted stock.",
        minutes: 3,
        meaning:
            "Inventory status describes whether products can be used, sold, moved or allocated.",
        importance:
            "Status restrictions prevent damaged, expired or unapproved products from being used incorrectly.",
        steps: [
            "Review the inventory status.",
            "Check for quality holds.",
            "Check allocation or reservation restrictions.",
            "Verify the approved action.",
            "Escalate unclear statuses to a supervisor.",
        ],
        example:
            "A pallet contains 100 units, but 20 are on quality hold. The held units may not be available for normal fulfillment.",
        tip:
            "Inventory status codes vary between WMS providers.",
    },

    {
        id: "using-command-center",
        title: "Using the VID WMS Command Center",
        category: "wcm",
        description:
            "Understand your warehouse intelligence dashboard.",
        minutes: 4,
        meaning:
            "The Command Center provides a visual overview of warehouse locations, inventory and operational activity.",
        importance:
            "It helps users understand warehouse conditions without reviewing multiple complicated screens.",
        steps: [
            "Sign in to VID WMS.",
            "Select your authorized warehouse.",
            "Open the Command Center.",
            "Review the warehouse map.",
            "Search for a location or product.",
            "Open a location to inspect its details.",
        ],
        example:
            "A supervisor searches for a storage location and reviews its assigned rack, inventory and transport activity.",
        tip:
            "If demonstration data is displayed, do not treat it as live warehouse inventory.",
    },

    {
        id: "warehouse-map",
        title: "Using the interactive warehouse map",
        category: "wcm",
        description:
            "Find and understand storage locations visually.",
        minutes: 4,
        meaning:
            "The warehouse map displays storage locations and their recorded operational conditions.",
        importance:
            "It helps users identify available storage, occupied locations and warehouse exceptions.",
        steps: [
            "Open the warehouse map.",
            "Use zoom controls to adjust the view.",
            "Drag the map to explore different areas.",
            "Search for a location or product.",
            "Select a highlighted location.",
            "Open its location intelligence panel.",
        ],
        example:
            "Search for location A-01-04 to find its position on the warehouse map.",
        tip:
            "Map colors represent recorded or inferred conditions, not a substitute for physical verification.",
    },

    {
        id: "layout-editor",
        title: "Designing your warehouse map",
        category: "wcm",
        description:
            "Learn how the warehouse layout editor works.",
        minutes: 5,
        meaning:
            "The layout editor lets authorized users organize storage locations and map annotations.",
        importance:
            "An accurate map helps workers understand the physical arrangement of a warehouse.",
        steps: [
            "Open the layout editor.",
            "Find an unplaced storage location.",
            "Drag the location onto the map.",
            "Position it according to the physical layout.",
            "Add area labels or annotations.",
            "Review the layout.",
            "Save the layout.",
            "Verify that saved changes persist after reopening.",
        ],
        example:
            "An administrator arranges storage locations into rows representing three warehouse aisles.",
        tip:
            "Permanent cloud saving requires the warehouse data adapter to be connected.",
    },

    {
        id: "location-intelligence",
        title: "Understanding location intelligence",
        category: "wcm",
        description:
            "See everything associated with a storage location.",
        minutes: 4,
        meaning:
            "Location intelligence brings together the recorded location, rack, inventory and transport information.",
        importance:
            "It helps users investigate warehouse problems from a single location panel.",
        steps: [
            "Find a storage location.",
            "Double-click the location to open its details.",
            "Review the operational status.",
            "Review the assigned rack.",
            "Inspect inventory records.",
            "Review associated transport tasks.",
            "Review available location recordings.",
        ],
        example:
            "A supervisor opens a location to investigate why a rack is disabled or why a transport task is associated with it.",
        tip:
            "Confirm the selected warehouse and location before making changes.",
    },

    {
        id: "transport-tasks",
        title: "Understanding transport tasks",
        category: "wcm",
        description:
            "Learn how warehouse movements are represented.",
        minutes: 4,
        meaning:
            "A transport task represents a planned or active movement of a rack or handling unit between locations.",
        importance:
            "Transport tasks help coordinate movements and reduce conflicting location assignments.",
        steps: [
            "Identify the rack or handling unit.",
            "Verify the source location.",
            "Verify the destination location.",
            "Check location availability.",
            "Review or create the authorized movement task.",
            "Monitor the task status.",
            "Confirm completion using the approved process.",
        ],
        example:
            "Rack R-100 is scheduled to move from A-01-01 to B-02-03.",
        tip:
            "Creating a task does not mean a physical movement has already occurred.",
    },

    {
        id: "location-video",
        title: "Using Location Video Reels",
        category: "wcm",
        description:
            "Attach visual evidence to warehouse storage locations.",
        minutes: 4,
        meaning:
            "Location Video Reels are recordings associated with specific mapped warehouse storage locations.",
        importance:
            "They can help investigate damaged inventory, incorrect storage, inspection findings and shift handoff issues.",
        steps: [
            "Identify the correct warehouse.",
            "Find the storage location on the map.",
            "Open the location intelligence panel.",
            "Open Location Video Intelligence.",
            "Record or select an approved location video.",
            "Add useful inspection context.",
            "Upload the recording when storage is configured.",
            "Verify that the recording is linked to the correct location.",
        ],
        example:
            "A worker records a damaged pallet at location A-03-02. A supervisor can review the location-specific recording later.",
        tip:
            "Follow company recording policies. Avoid unnecessary footage of employees, personal information or confidential documents.",
    },

    {
        id: "warehouse-analytics",
        title: "Understanding warehouse analytics",
        category: "wcm",
        description:
            "Learn what warehouse performance numbers mean.",
        minutes: 4,
        meaning:
            "Warehouse analytics summarize operational records to help identify trends, problems and improvement opportunities.",
        importance:
            "Analytics help supervisors make better decisions when the underlying data is accurate.",
        steps: [
            "Review the selected warehouse.",
            "Check the data source and freshness.",
            "Review storage occupancy.",
            "Review inventory records.",
            "Review transport activity.",
            "Investigate exceptions and unusual changes.",
        ],
        example:
            "A warehouse has 1,000 enabled storage locations and 750 occupied locations. Its location occupancy is 75 percent.",
        tip:
            "Location occupancy is not the same as physical volume utilization.",
    },

    {
        id: "connecting-wms",
        title: "Connecting an existing WMS",
        category: "integrations",
        description:
            "Understand how external warehouse systems connect.",
        minutes: 5,
        meaning:
            "A WMS integration transfers approved warehouse information from an external system into VID WMS.",
        importance:
            "It allows customers to visualize warehouse information without necessarily replacing their existing WMS.",
        steps: [
            "Identify your existing WMS provider.",
            "Request approved integration access.",
            "Identify the warehouse and required data.",
            "Map external fields to VID WMS fields.",
            "Validate a test warehouse snapshot.",
            "Verify warehouse-specific database access.",
            "Test synchronization before production use.",
        ],
        example:
            "An approved Blue Yonder export contains storage locations and inventory records. A configured adapter translates those records into VID WMS's data format.",
        tip:
            "A provider listed in Integration Readiness is not necessarily connected.",
    },

    {
        id: "warehouse-exceptions",
        title: "Solving warehouse exceptions",
        category: "support",
        description:
            "Understand common warehouse problems.",
        minutes: 4,
        meaning:
            "An exception is a warehouse condition that requires investigation or corrective action.",
        importance:
            "Unresolved exceptions can cause inaccurate inventory, delayed orders and operational disruptions.",
        steps: [
            "Identify the affected location or task.",
            "Review its recorded status.",
            "Check associated inventory and rack records.",
            "Review available visual evidence.",
            "Identify the likely cause.",
            "Escalate or correct the problem using approved procedures.",
            "Verify the resolution.",
        ],
        example:
            "A transport task cannot complete because its destination is occupied. The supervisor investigates the assignment before authorizing another movement.",
        tip:
            "Never bypass an operational restriction simply to remove an exception.",
    },

    {
        id: "warehouse-security",
        title: "Warehouse security and permissions",
        category: "support",
        description:
            "Understand safe warehouse system access.",
        minutes: 3,
        meaning:
            "Warehouse security ensures that users can only access authorized facilities, records and operations.",
        importance:
            "It protects customer information and prevents unauthorized warehouse changes.",
        steps: [
            "Use your own account.",
            "Select only authorized warehouses.",
            "Follow assigned role permissions.",
            "Protect passwords and integration credentials.",
            "Report unexpected access or data.",
            "Sign out of shared devices.",
        ],
        example:
            "A warehouse viewer can inspect authorized records but should not automatically receive permission to modify inventory or warehouse layouts.",
        tip:
            "Frontend permissions must be supported by server-side authorization and database security.",
    },

];


/* =========================================================
   WMS INTEGRATION GUIDES
   ========================================================= */

const integrations: IntegrationGuide[] = [

    {
        name: "Blue Yonder / JDA",
        description:
            "Enterprise warehouse management and supply chain operations.",
        methods: [
            "Approved API",
            "Approved database views",
            "Scheduled file exports",
        ],
        requirements: [
            "Authorized warehouse identifier",
            "Supported integration interface",
            "Location master data",
            "Inventory records",
            "Task records",
            "Approved access credentials",
        ],
        steps: [
            "Contact your Blue Yonder administrator.",
            "Identify the installed WMS version.",
            "Request an approved read-only integration method.",
            "Obtain sample location and inventory records.",
            "Map external identifiers to VID WMS fields.",
            "Validate the imported warehouse snapshot.",
            "Configure and test the synchronization adapter.",
        ],
        example:
            "A source field such as stoloc may represent a storage location, while prtnum may represent a product identifier. Confirm the actual schema with your administrator.",
    },

    {
        name: "Manhattan Associates",
        description:
            "Enterprise warehouse fulfillment and inventory management.",
        methods: [
            "Supported APIs",
            "Middleware",
            "Approved file exports",
        ],
        requirements: [
            "Manhattan product and version",
            "Facility identifier",
            "Authorized integration access",
            "Inventory and location data",
        ],
        steps: [
            "Identify the Manhattan WMS product.",
            "Contact the integration administrator.",
            "Request supported API or export access.",
            "Identify facility and location identifiers.",
            "Map inventory and task records.",
            "Validate a test import.",
            "Enable synchronization after approval.",
        ],
        example:
            "An approved facility inventory export is translated into VID WMS location and inventory records.",
    },

    {
        name: "SAP Extended Warehouse Management",
        description:
            "SAP warehouse execution and inventory management.",
        methods: [
            "Supported SAP APIs",
            "OData where available",
            "Enterprise middleware",
            "Approved exports",
        ],
        requirements: [
            "SAP system and version",
            "Warehouse number",
            "Storage bin information",
            "Product and handling unit data",
            "Authorized integration access",
        ],
        steps: [
            "Contact your SAP EWM administrator.",
            "Identify the warehouse number.",
            "Identify available integration services.",
            "Retrieve approved storage bin records.",
            "Map products and handling units.",
            "Validate warehouse-specific records.",
            "Test the synchronization process.",
        ],
        example:
            "SAP storage bins can be mapped to VID WMS storage locations using approved external identifiers.",
    },

    {
        name: "Oracle Warehouse Management",
        description:
            "Warehouse inventory and fulfillment operations.",
        methods: [
            "Supported REST APIs",
            "Middleware",
            "Approved file integration",
        ],
        requirements: [
            "Oracle WMS product and version",
            "Facility identifier",
            "Authorized integration credentials",
            "Location and inventory records",
        ],
        steps: [
            "Contact your Oracle WMS administrator.",
            "Identify the available integration interface.",
            "Request authorized access.",
            "Retrieve a sample warehouse dataset.",
            "Map locations, products and quantities.",
            "Validate imported records.",
            "Test scheduled synchronization.",
        ],
        example:
            "An approved Oracle inventory response can be normalized into VID WMS inventory records.",
    },

    {
        name: "Custom WMS API",
        description:
            "Connect a warehouse system using its supported API.",
        methods: [
            "REST API",
            "JSON",
            "Approved middleware",
            "Webhooks where supported",
        ],
        requirements: [
            "API documentation",
            "Authorized endpoint",
            "Authentication method",
            "Warehouse identifier",
            "Sample response data",
        ],
        steps: [
            "Obtain the API documentation.",
            "Identify the supported authentication method.",
            "Configure credentials on the backend.",
            "Retrieve a test warehouse snapshot.",
            "Map external fields.",
            "Validate data and warehouse ownership.",
            "Configure retries and synchronization monitoring.",
        ],
        example:
            "An API returns a list of storage locations and inventory records that a backend adapter converts into VID WMS's normalized format.",
    },

    {
        name: "CSV / Excel Integration",
        description:
            "Import warehouse information using spreadsheet files.",
        methods: [
            "CSV files",
            "Excel XLSX files",
            "Scheduled file exports",
        ],
        requirements: [
            "Authorized warehouse data export",
            "Consistent column names",
            "Unique record identifiers",
            "Correct quantities and data types",
            "Configured import adapter",
        ],
        steps: [
            "Export approved warehouse data.",
            "Separate locations, inventory and rack records.",
            "Review spreadsheet column names.",
            "Map columns to VID WMS fields.",
            "Validate missing or duplicate records.",
            "Preview the proposed import.",
            "Import into the authorized warehouse.",
            "Verify the imported record totals.",
        ],
        example:
            "A locations spreadsheet contains location codes, area codes, enabled status and optional map coordinates.",
    },

];


/* =========================================================
   WAREHOUSE DICTIONARY
   ========================================================= */

const dictionary: DictionaryTerm[] = [

    {
        term: "WMS",
        fullName: "Warehouse Management System",
        definition:
            "Software used to manage warehouse inventory and operations.",
        example: "Blue Yonder, Manhattan, SAP EWM.",
    },
    {
        term: "SKU",
        fullName: "Stock Keeping Unit",
        definition:
            "A unique identifier for a product type or variation.",
        example: "BOOT-BLACK-SIZE10.",
    },
    {
        term: "LPN",
        fullName: "License Plate Number",
        definition:
            "An identifier assigned to a handling unit.",
        example: "A barcode identifying a pallet.",
    },
    {
        term: "ASN",
        fullName: "Advance Shipping Notice",
        definition:
            "Information about a shipment expected to arrive.",
        example: "A supplier sends expected delivery details.",
    },
    {
        term: "PO",
        fullName: "Purchase Order",
        definition:
            "A document authorizing the purchase of products.",
        example: "An order for 500 pairs of shoes.",
    },
    {
        term: "SO",
        fullName: "Sales Order",
        definition:
            "A record of products ordered by a customer.",
        example: "A customer orders three products.",
    },
    {
        term: "FIFO",
        fullName: "First In, First Out",
        definition:
            "A method that prioritizes older received inventory.",
        example: "Pick the oldest eligible stock first.",
    },
    {
        term: "FEFO",
        fullName: "First Expired, First Out",
        definition:
            "A method that prioritizes inventory with the earliest expiration date.",
        example: "Pick the earliest eligible expiration date.",
    },
    {
        term: "UOM",
        fullName: "Unit of Measure",
        definition:
            "The unit used to describe inventory quantity.",
        example: "Each, case, carton or pallet.",
    },
    {
        term: "AGV",
        fullName: "Automated Guided Vehicle",
        definition:
            "A vehicle that follows controlled routes to move materials.",
        example: "A vehicle transporting a warehouse rack.",
    },
    {
        term: "AMR",
        fullName: "Autonomous Mobile Robot",
        definition:
            "A mobile robot capable of navigating its environment.",
        example: "A robot transporting order containers.",
    },
    {
        term: "RF",
        fullName: "Radio Frequency",
        definition:
            "Wireless technology commonly used by warehouse scanning devices.",
        example: "A handheld barcode scanner.",
    },
    {
        term: "EDI",
        fullName: "Electronic Data Interchange",
        definition:
            "A standardized method of exchanging business documents electronically.",
        example: "Electronic purchase orders and shipment notices.",
    },
    {
        term: "API",
        fullName: "Application Programming Interface",
        definition:
            "An interface allowing software systems to exchange information.",
        example: "VID WMS retrieves approved warehouse records.",
    },
    {
        term: "KPI",
        fullName: "Key Performance Indicator",
        definition:
            "A measurement used to evaluate performance.",
        example: "Inventory accuracy or order accuracy.",
    },
    {
        term: "3PL",
        fullName: "Third-Party Logistics",
        definition:
            "A company providing logistics services for other businesses.",
        example: "A warehouse fulfilling orders for retailers.",
    },
    {
        term: "RMA",
        fullName: "Return Merchandise Authorization",
        definition:
            "An authorization used to manage returned products.",
        example: "A reference for a customer return.",
    },
    {
        term: "ERP",
        fullName: "Enterprise Resource Planning",
        definition:
            "Software that manages business processes and resources.",
        example: "A system managing purchasing and accounting.",
    },
    {
        term: "TMS",
        fullName: "Transportation Management System",
        definition:
            "Software used to manage transportation and shipments.",
        example: "Planning outbound carrier deliveries.",
    },
    {
        term: "WCS",
        fullName: "Warehouse Control System",
        definition:
            "Software that coordinates warehouse automation equipment.",
        example: "Controlling conveyor routing.",
    },
    {
        term: "WES",
        fullName: "Warehouse Execution System",
        definition:
            "Software that coordinates warehouse work execution.",
        example: "Balancing work across picking stations.",
    },
    {
        term: "SWI",
        fullName: "Site-specific work instruction or implementation term",
        definition:
            "An abbreviation whose meaning depends on the warehouse and WMS implementation.",
        example:
            "Confirm the local meaning with your Blue Yonder administrator or site documentation.",
    },
    {
        term: "Putaway",
        fullName: "Inventory Putaway",
        definition:
            "Moving received inventory into approved storage.",
        example: "Receiving dock to storage location.",
    },
    {
        term: "Staging",
        fullName: "Temporary Staging Area",
        definition:
            "An area where products wait for the next operation.",
        example: "Orders waiting to be loaded.",
    },
    {
        term: "Replenishment",
        fullName: "Inventory Replenishment",
        definition:
            "Moving inventory to refill a picking location.",
        example: "Reserve storage to picking storage.",
    },
    {
        term: "Cycle Count",
        fullName: "Inventory Cycle Counting",
        definition:
            "Counting selected inventory to verify accuracy.",
        example: "Counting one aisle today.",
    },
    {
        term: "Allocation",
        fullName: "Inventory Allocation",
        definition:
            "Assigning eligible inventory to an order or demand.",
        example: "Reserving five units for an order.",
    },
    {
        term: "Cross-docking",
        fullName: "Cross-docking",
        definition:
            "Moving incoming products toward outbound shipping with limited storage.",
        example: "Receiving directly into outbound staging.",
    },
    {
        term: "Short Pick",
        fullName: "Picking Shortage",
        definition:
            "When the requested picking quantity cannot be fulfilled.",
        example: "Five requested but only three found.",
    },
    {
        term: "Overage",
        fullName: "Inventory Overage",
        definition:
            "More inventory is physically found than expected.",
        example: "Expected 20 units but counted 22.",
    },
    {
        term: "Shortage",
        fullName: "Inventory Shortage",
        definition:
            "Less inventory is physically found than expected.",
        example: "Expected 20 units but counted 18.",
    },
    {
        term: "Lot",
        fullName: "Lot or Batch Number",
        definition:
            "An identifier for a group of related products.",
        example: "A production batch of food products.",
    },
    {
        term: "Dock",
        fullName: "Loading Dock",
        definition:
            "An area used to load or unload transportation vehicles.",
        example: "Receiving Dock 05.",
    },
    {
        term: "Bin",
        fullName: "Storage Bin",
        definition:
            "An identified position used to store inventory.",
        example: "Location A-01-02.",
    },
    {
        term: "RLS",
        fullName: "Row Level Security",
        definition:
            "Database policies that restrict access to individual records.",
        example:
            "A user can only retrieve records for authorized warehouses.",
    },

];


/* =========================================================
   KNOWLEDGE QUIZ
   ========================================================= */

const quiz: QuizQuestion[] = [

    {
        question: "What does WMS stand for?",
        answers: [
            "Warehouse Management System",
            "Weekly Material Storage",
            "Warehouse Marketing Service",
        ],
        correct: 0,
        explanation:
            "A Warehouse Management System manages warehouse inventory and operations.",
    },

    {
        question:
            "What is the purpose of a storage location code?",
        answers: [
            "Identify a customer's payment",
            "Identify where inventory can be stored",
            "Identify an employee's salary",
        ],
        correct: 1,
        explanation:
            "A storage location code works like an address inside a warehouse.",
    },

    {
        question: "What does a SKU identify?",
        answers: [
            "A truck driver",
            "A warehouse building",
            "A product type or variation",
        ],
        correct: 2,
        explanation:
            "A SKU identifies a specific product or product variation.",
    },

    {
        question: "What is putaway?",
        answers: [
            "Moving received products into storage",
            "Shipping products to customers",
            "Deleting inventory",
        ],
        correct: 0,
        explanation:
            "Putaway moves received products into approved storage locations.",
    },

    {
        question:
            "What should you do if physical inventory differs from recorded inventory?",
        answers: [
            "Ignore the difference",
            "Report and investigate the discrepancy",
            "Delete the inventory record",
        ],
        correct: 1,
        explanation:
            "Inventory discrepancies require investigation and approved corrective procedures.",
    },

    {
        question:
            "Does a listed WMS provider mean it is connected?",
        answers: [
            "Yes, always",
            "Yes, if the logo appears",
            "No, its integration must be configured and verified",
        ],
        correct: 2,
        explanation:
            "An integration listing does not establish a live data connection.",
    },

    {
        question:
            "What is the purpose of a Location Video Reel?",
        answers: [
            "Provide visual evidence for a storage location",
            "Replace inventory transactions",
            "Automatically approve warehouse adjustments",
        ],
        correct: 0,
        explanation:
            "Location videos provide visual context associated with specific storage locations.",
    },

    {
        question:
            "What does replenishment normally do?",
        answers: [
            "Increase total warehouse stock",
            "Move inventory to refill picking locations",
            "Delete old products",
        ],
        correct: 1,
        explanation:
            "Replenishment changes where existing inventory is stored.",
    },

    {
        question:
            "What does an available map location mean?",
        answers: [
            "It can safely store absolutely anything",
            "It has unlimited capacity",
            "It appears available according to recorded conditions",
        ],
        correct: 2,
        explanation:
            "Availability does not replace physical capacity, compatibility and safety checks.",
    },

    {
        question:
            "Where should external WMS secret credentials be stored?",
        answers: [
            "In public frontend code",
            "In secure backend configuration",
            "In a public spreadsheet",
        ],
        correct: 1,
        explanation:
            "Integration secrets belong in secure backend configuration, not browser code.",
    },

];


/* =========================================================
   WAREHOUSE STATUS GUIDE
   ========================================================= */

const warehouseStatuses = [
    {
        name: "Available",
        color: "#10B981",
        description:
            "No rack or conflicting active task is recorded.",
    },
    {
        name: "Occupied",
        color: "#3B82F6",
        description:
            "A rack is assigned to the storage location.",
    },
    {
        name: "Reserved",
        color: "#F59E0B",
        description:
            "An incoming movement or reservation is recorded.",
    },
    {
        name: "In transit",
        color: "#8B5CF6",
        description:
            "An associated warehouse movement is active.",
    },
    {
        name: "Exception",
        color: "#EF4444",
        description:
            "A recorded condition requires investigation.",
    },
    {
        name: "Disabled",
        color: "#94A3B8",
        description:
            "The location is restricted from normal operations.",
    },
];


/* =========================================================
   FREQUENTLY ASKED QUESTIONS
   ========================================================= */

const faqs = [
    {
        question:
            "Does VID WMS replace my existing WMS?",
        answer:
            "Not necessarily. VID WMS is designed to provide a visual intelligence layer for warehouse data. Your existing WMS may remain the authoritative system for operational transactions.",
    },
    {
        question:
            "Why do I see demonstration inventory?",
        answer:
            "The application may be using its original demonstration dataset while the warehouse-specific Supabase adapter is being configured.",
    },
    {
        question:
            "Why does my WMS say Not configured?",
        answer:
            "The external connector has not been configured or verified. A supported data format does not automatically establish a connection.",
    },
    {
        question:
            "Can I import an Excel spreadsheet?",
        answer:
            "Excel integration requires a configured import engine, field mapping, validation and authorized warehouse-specific database writes.",
    },
    {
        question:
            "Why is a location showing an exception?",
        answer:
            "The application may have detected a disabled rack, conflicting assignment or associated transport exception. Open the location details and investigate the recorded condition.",
    },
    {
        question:
            "Why can I not edit a location?",
        answer:
            "Your account may lack editing permission, or an active task or conflicting assignment may prevent changes.",
    },
    {
        question:
            "Why are inventory changes not saved?",
        answer:
            "The original warehouse interface may update local application state. Permanent cloud persistence requires the Supabase operational adapter.",
    },
    {
        question:
            "Can I upload videos for every storage location?",
        answer:
            "Location-specific recordings require a configured video storage service, warehouse authorization and location-specific access policies.",
    },
    {
        question:
            "Does an empty location mean it is safe to use?",
        answer:
            "No. Always verify physical capacity, equipment compatibility, restrictions and site safety procedures.",
    },
    {
        question:
            "What if the map and physical warehouse do not match?",
        answer:
            "Verify data freshness, the selected warehouse, location identifiers and the physical condition. Report discrepancies through approved warehouse procedures.",
    },
    {
        question:
            "Where is my learning progress saved?",
        answer:
            "This version saves lesson completion in the current browser. It does not synchronize learning progress between devices or user accounts.",
    },
];


/* =========================================================
   LOCAL LEARNING PROGRESS
   ========================================================= */

const PROGRESS_KEY =
    "wcm-easy-wms-progress-v1";

function loadProgress(): string[] {

    try {

        const stored =
            localStorage.getItem(PROGRESS_KEY);

        if (!stored) {
            return [];
        }

        const parsed: unknown =
            JSON.parse(stored);

        if (!Array.isArray(parsed)) {
            return [];
        }

        const validIds = new Set(
            lessons.map((lesson) => lesson.id)
        );

        return Array.from(
            new Set(
                parsed.filter(
                    (value): value is string =>
                        typeof value === "string" &&
                        validIds.has(value)
                )
            )
        );

    } catch {

        return [];

    }

}

function saveProgress(
    completed: string[]
): void {

    try {

        localStorage.setItem(
            PROGRESS_KEY,
            JSON.stringify(completed)
        );

    } catch {

        // Learning remains available when
        // browser storage is unavailable.

    }

}


/* =========================================================
   REUSABLE SECTION TITLE
   ========================================================= */

function SectionTitle({
    icon,
    title,
    description,
}: {
    icon: ReactNode;
    title: string;
    description?: string;
}) {

    return (

        <Stack
            direction="row"
            spacing={1.5}
            alignItems="center"
            sx={{ mb: 2 }}
        >

            <Box
                sx={{
                    color: "primary.main",
                    display: "flex",
                }}
            >
                {icon}
            </Box>

            <Box>

                <Typography
                    variant="h6"
                    fontWeight={800}
                >
                    {title}
                </Typography>

                {description && (

                    <Typography
                        variant="body2"
                        color="text.secondary"
                    >
                        {description}
                    </Typography>

                )}

            </Box>

        </Stack>

    );

}


/* =========================================================
   LESSON DETAIL COMPONENT
   ========================================================= */

function LessonDetail({
    lesson,
    completed,
    onComplete,
    onBack,
}: {
    lesson: Lesson;
    completed: boolean;
    onComplete: () => void;
    onBack: () => void;
}) {

    return (

        <Paper
            variant="outlined"
            sx={{
                p: { xs: 2, md: 4 },
                borderRadius: 4,
            }}
        >

            <Stack spacing={3}>

                <Button
                    startIcon={<ArrowBackRounded />}
                    onClick={onBack}
                    sx={{ alignSelf: "flex-start" }}
                >
                    All lessons
                </Button>

                <Stack
                    direction="row"
                    spacing={1}
                    flexWrap="wrap"
                    useFlexGap
                >

                    <Chip
                        label={`${lesson.minutes} min read`}
                        size="small"
                        variant="outlined"
                    />

                    <Chip
                        label="Beginner friendly"
                        size="small"
                        variant="outlined"
                    />

                    {completed && (

                        <Chip
                            label="Completed"
                            color="success"
                            size="small"
                            icon={<CheckCircleRounded />}
                        />

                    )}

                </Stack>

                <Box>

                    <Typography
                        variant="h4"
                        fontWeight={850}
                    >
                        {lesson.title}
                    </Typography>

                    <Typography
                        color="text.secondary"
                        sx={{ mt: 1 }}
                    >
                        {lesson.description}
                    </Typography>

                </Box>

                <Divider />

                <Box>

                    <SectionTitle
                        icon={<HelpOutlineRounded />}
                        title="What does it mean?"
                    />

                    <Typography
                        sx={{ lineHeight: 1.9 }}
                    >
                        {lesson.meaning}
                    </Typography>

                </Box>

                <Box>

                    <SectionTitle
                        icon={<LightbulbRounded />}
                        title="Why does it matter?"
                    />

                    <Typography
                        sx={{ lineHeight: 1.9 }}
                    >
                        {lesson.importance}
                    </Typography>

                </Box>

                <Box>

                    <SectionTitle
                        icon={<AssignmentRounded />}
                        title="How it works"
                        description="Follow these simple steps."
                    />

                    <Stack spacing={1.5}>

                        {lesson.steps.map(
                            (step, index) => (

                                <Stack
                                    key={step}
                                    direction="row"
                                    spacing={2}
                                    alignItems="flex-start"
                                >

                                    <Box
                                        sx={{
                                            width: 34,
                                            height: 34,
                                            flexShrink: 0,
                                            borderRadius: 2,
                                            bgcolor: "primary.main",
                                            color: "primary.contrastText",
                                            display: "grid",
                                            placeItems: "center",
                                            fontWeight: 800,
                                        }}
                                    >
                                        {index + 1}
                                    </Box>

                                    <Typography
                                        sx={{
                                            pt: 0.65,
                                            lineHeight: 1.7,
                                        }}
                                    >
                                        {step}
                                    </Typography>

                                </Stack>

                            )
                        )}

                    </Stack>

                </Box>

                <Paper
                    variant="outlined"
                    sx={{
                        p: 2.5,
                        borderRadius: 3,
                        bgcolor: "action.hover",
                    }}
                >

                    <SectionTitle
                        icon={<WarehouseRounded />}
                        title="Real-world example"
                    />

                    <Typography
                        sx={{ lineHeight: 1.8 }}
                    >
                        {lesson.example}
                    </Typography>

                </Paper>

                <Alert
                    severity="info"
                    icon={<LightbulbRounded />}
                >

                    <Typography
                        fontWeight={800}
                        sx={{ mb: 0.5 }}
                    >
                        Remember this
                    </Typography>

                    {lesson.tip}

                </Alert>

                <Button
                    variant="contained"
                    size="large"
                    disabled={completed}
                    startIcon={<CheckCircleRounded />}
                    onClick={onComplete}
                    sx={{
                        py: 1.5,
                        borderRadius: 2,
                        textTransform: "none",
                        fontWeight: 800,
                    }}
                >
                    {completed
                        ? "Lesson completed"
                        : "Mark lesson as completed"}
                </Button>

            </Stack>

        </Paper>

    );

}


/* =========================================================
   INTEGRATION GUIDE COMPONENT
   ========================================================= */

function IntegrationCard({
    integration,
}: {
    integration: IntegrationGuide;
}) {

    return (

        <Accordion
            disableGutters
            elevation={0}
            sx={{
                border: 1,
                borderColor: "divider",
                borderRadius: "12px !important",
                overflow: "hidden",
                "&:before": {
                    display: "none",
                },
            }}
        >

            <AccordionSummary
                expandIcon={<ExpandMoreRounded />}
            >

                <Stack
                    direction="row"
                    spacing={1.5}
                    alignItems="center"
                    sx={{ width: "100%", pr: 1 }}
                >

                    <CableRounded color="primary" />

                    <Box sx={{ flex: 1 }}>

                        <Typography fontWeight={800}>
                            {integration.name}
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            {integration.description}
                        </Typography>

                    </Box>

                    <Chip
                        label="Setup guide"
                        size="small"
                        variant="outlined"
                    />

                </Stack>

            </AccordionSummary>

            <AccordionDetails>

                <Stack spacing={2.5}>

                    <Alert severity="info">
                        This guide explains the integration
                        process. It does not indicate a live
                        connection or verified connector.
                    </Alert>

                    <Box>

                        <Typography
                            fontWeight={800}
                            sx={{ mb: 1 }}
                        >
                            Possible connection methods
                        </Typography>

                        <Stack
                            direction="row"
                            spacing={1}
                            flexWrap="wrap"
                            useFlexGap
                        >

                            {integration.methods.map(
                                (method) => (

                                    <Chip
                                        key={method}
                                        label={method}
                                        size="small"
                                        variant="outlined"
                                    />

                                )
                            )}

                        </Stack>

                    </Box>

                    <Box>

                        <Typography
                            fontWeight={800}
                            sx={{ mb: 1 }}
                        >
                            What you need
                        </Typography>

                        <Stack spacing={1}>

                            {integration.requirements.map(
                                (requirement) => (

                                    <Stack
                                        key={requirement}
                                        direction="row"
                                        spacing={1}
                                        alignItems="center"
                                    >

                                        <CheckCircleRounded
                                            sx={{
                                                fontSize: 18,
                                                color: "text.secondary",
                                            }}
                                        />

                                        <Typography variant="body2">
                                            {requirement}
                                        </Typography>

                                    </Stack>

                                )
                            )}

                        </Stack>

                    </Box>

                    <Divider />

                    <Typography fontWeight={800}>
                        How to connect
                    </Typography>

                    {integration.steps.map(
                        (step, index) => (

                            <Stack
                                key={step}
                                direction="row"
                                spacing={1.5}
                                alignItems="flex-start"
                            >

                                <Chip
                                    label={index + 1}
                                    color="primary"
                                    size="small"
                                />

                                <Typography variant="body2">
                                    {step}
                                </Typography>

                            </Stack>

                        )
                    )}

                    <Alert severity="info">

                        <Typography fontWeight={800}>
                            Example
                        </Typography>

                        {integration.example}

                    </Alert>

                </Stack>

            </AccordionDetails>

        </Accordion>

    );

}


/* =========================================================
   WAREHOUSE FLOW COMPONENT
   ========================================================= */

function WarehouseFlow() {

    const stages = [
        {
            name: "Receiving",
            icon: <LocalShippingRounded />,
            color: "#2563EB",
        },
        {
            name: "Putaway",
            icon: <LocationOnRounded />,
            color: "#0891B2",
        },
        {
            name: "Storage",
            icon: <WarehouseRounded />,
            color: "#059669",
        },
        {
            name: "Picking",
            icon: <Inventory2Rounded />,
            color: "#D97706",
        },
        {
            name: "Packing",
            icon: <AssignmentRounded />,
            color: "#7C3AED",
        },
        {
            name: "Shipping",
            icon: <LocalShippingRounded />,
            color: "#475569",
        },
    ];

    return (

        <Paper
            variant="outlined"
            sx={{
                p: 2.5,
                borderRadius: 3,
            }}
        >

            <SectionTitle
                icon={<WarehouseRounded />}
                title="How a warehouse works"
                description="The simplified journey of a product."
            />

            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: {
                        xs: "repeat(2, minmax(0, 1fr))",
                        sm: "repeat(3, minmax(0, 1fr))",
                        lg: "repeat(6, minmax(0, 1fr))",
                    },
                    gap: 1.5,
                }}
            >

                {stages.map((stage, index) => (

                    <Paper
                        key={stage.name}
                        variant="outlined"
                        sx={{
                            p: 2,
                            textAlign: "center",
                            borderRadius: 3,
                            bgcolor: alpha(
                                stage.color,
                                0.06
                            ),
                            borderColor: alpha(
                                stage.color,
                                0.25
                            ),
                        }}
                    >

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Step {index + 1}
                        </Typography>

                        <Box
                            sx={{
                                color: stage.color,
                                my: 1,
                                "& svg": {
                                    fontSize: 32,
                                },
                            }}
                        >
                            {stage.icon}
                        </Box>

                        <Typography
                            variant="body2"
                            fontWeight={800}
                        >
                            {stage.name}
                        </Typography>

                    </Paper>

                ))}

            </Box>

        </Paper>

    );

}


/* =========================================================
   INTERACTIVE KNOWLEDGE QUIZ
   ========================================================= */

function KnowledgeQuiz() {

    const [questionIndex, setQuestionIndex] =
        useState(0);

    const [answers, setAnswers] =
        useState<number[]>([]);

    const finished =
        questionIndex >= quiz.length;

    const score = answers.reduce(
        (total, answer, index) =>
            total +
            (answer === quiz[index]?.correct ? 1 : 0),
        0
    );

    const current = quiz[questionIndex];

    const selected = answers[questionIndex];

    const answered = selected !== undefined;

    function restart() {

        setQuestionIndex(0);

        setAnswers([]);

    }

    return (

        <Paper
            variant="outlined"
            sx={{
                p: { xs: 2, md: 4 },
                borderRadius: 4,
            }}
        >

            <Stack spacing={3}>

                <SectionTitle
                    icon={<SchoolRounded />}
                    title="Test your warehouse knowledge"
                    description="Practice what you have learned."
                />

                <LinearProgress
                    variant="determinate"
                    value={
                        (answers.length / quiz.length) * 100
                    }
                    sx={{
                        height: 8,
                        borderRadius: 10,
                    }}
                />

                {finished ? (

                    <Stack
                        spacing={2}
                        alignItems="center"
                        sx={{ py: 3 }}
                    >

                        <SchoolRounded
                            color="primary"
                            sx={{ fontSize: 72 }}
                        />

                        <Typography
                            variant="h2"
                            fontWeight={850}
                        >
                            {score}/{quiz.length}
                        </Typography>

                        <Typography
                            variant="h6"
                            fontWeight={800}
                        >
                            Quiz completed
                        </Typography>

                        <Typography
                            color="text.secondary"
                            textAlign="center"
                        >
                            {score >= 8
                                ? "Great work. You understand the warehouse fundamentals."
                                : "Keep practicing. Review the lessons and try again."}
                        </Typography>

                        <Button
                            variant="contained"
                            startIcon={<RestartAltRounded />}
                            onClick={restart}
                        >
                            Try again
                        </Button>

                    </Stack>

                ) : (

                    <>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                            fontWeight={700}
                        >
                            Question {questionIndex + 1} of{" "}
                            {quiz.length}
                        </Typography>

                        <Typography
                            variant="h6"
                            fontWeight={800}
                        >
                            {current.question}
                        </Typography>

                        <Stack spacing={1.5}>

                            {current.answers.map(
                                (answer, index) => (

                                    <Button
                                        key={answer}
                                        variant={
                                            selected === index
                                                ? "contained"
                                                : "outlined"
                                        }
                                        disabled={answered}
                                        onClick={() => {

                                            if (!answered) {

                                                setAnswers(
                                                    (previous) => [
                                                        ...previous,
                                                        index,
                                                    ]
                                                );

                                            }

                                        }}
                                        sx={{
                                            justifyContent: "flex-start",
                                            textAlign: "left",
                                            textTransform: "none",
                                            p: 1.75,
                                            borderRadius: 2,
                                        }}
                                    >
                                        {answer}
                                    </Button>

                                )
                            )}

                        </Stack>

                        {answered && (

                            <Alert
                                severity={
                                    selected === current.correct
                                        ? "success"
                                        : "info"
                                }
                            >

                                <Typography fontWeight={800}>

                                    {selected === current.correct
                                        ? "Correct!"
                                        : "Not quite."}

                                </Typography>

                                {current.explanation}

                            </Alert>

                        )}

                        <Button
                            variant="contained"
                            disabled={!answered}
                            endIcon={<ArrowForwardRounded />}
                            onClick={() =>
                                setQuestionIndex(
                                    (previous) => previous + 1
                                )
                            }
                        >

                            {questionIndex === quiz.length - 1
                                ? "See results"
                                : "Next question"}

                        </Button>

                    </>

                )}

            </Stack>

        </Paper>

    );

}


/* =========================================================
   MAIN VID WMS PAGE
   ========================================================= */

type PageTab =
    | "learn"
    | "integrations"
    | "dictionary"
    | "quiz"
    | "faq";

export default function EasyWMS() {

    const theme = useTheme();

    const navigate = useNavigate();

    const darkMode =
        theme.palette.mode === "dark";

    const [tab, setTab] =
        useState<PageTab>("learn");

    const [category, setCategory] =
        useState<Category>("all");

    const [search, setSearch] =
        useState("");

    const [selectedLesson, setSelectedLesson] =
        useState<string | null>(null);

    const [completed, setCompleted] =
        useState<string[]>(loadProgress);

    const normalizedSearch =
        search.trim().toLowerCase();

    const progress =
        (completed.length / lessons.length) * 100;

    const activeLesson =
        lessons.find(
            (lesson) => lesson.id === selectedLesson
        );

    const filteredLessons = useMemo(() => {

        return lessons.filter((lesson) => {

            const matchesCategory =
                category === "all" ||
                lesson.category === category;

            const content = [
                lesson.title,
                lesson.description,
                lesson.meaning,
                lesson.importance,
                lesson.example,
                lesson.tip,
                ...lesson.steps,
            ]
                .join(" ")
                .toLowerCase();

            return (
                matchesCategory &&
                content.includes(normalizedSearch)
            );

        });

    }, [category, normalizedSearch]);

    const filteredDictionary = useMemo(() => {

        return dictionary.filter((item) => {

            return [
                item.term,
                item.fullName,
                item.definition,
                item.example,
            ]
                .join(" ")
                .toLowerCase()
                .includes(normalizedSearch);

        });

    }, [normalizedSearch]);

    const filteredIntegrations = useMemo(() => {

        return integrations.filter((item) => {

            return [
                item.name,
                item.description,
                ...item.methods,
                ...item.requirements,
                ...item.steps,
            ]
                .join(" ")
                .toLowerCase()
                .includes(normalizedSearch);

        });

    }, [normalizedSearch]);

    const filteredFaqs = useMemo(() => {

        return faqs.filter((item) => {

            return `${item.question} ${item.answer}`
                .toLowerCase()
                .includes(normalizedSearch);

        });

    }, [normalizedSearch]);

    function completeLesson(id: string) {

        const next = Array.from(
            new Set([...completed, id])
        );

        setCompleted(next);

        saveProgress(next);

    }

    function resetProgress() {

        const confirmed = window.confirm(
            "Reset all Easy WMS lesson progress on this browser?"
        );

        if (!confirmed) {
            return;
        }

        setCompleted([]);

        saveProgress([]);

    }

    function openLesson(id: string) {

        setTab("learn");

        setSelectedLesson(id);

        window.scrollTo({
            top: 0,
            behavior: "auto",
        });

    }

    function changeTab(next: PageTab) {

        setTab(next);

        setSearch("");

        setSelectedLesson(null);

    }

    const tabs: {
        id: PageTab;
        label: string;
        icon: ReactNode;
    }[] = [
        {
            id: "learn",
            label: "Learn WMS",
            icon: <SchoolRounded />,
        },
        {
            id: "integrations",
            label: "Integrations",
            icon: <CableRounded />,
        },
        {
            id: "dictionary",
            label: "Dictionary",
            icon: <MenuBookRounded />,
        },
        {
            id: "quiz",
            label: "Knowledge quiz",
            icon: <AssignmentRounded />,
        },
        {
            id: "faq",
            label: "Help and FAQ",
            icon: <HelpOutlineRounded />,
        },
    ];


    /* =====================================================
       PAGE INTERFACE
       ===================================================== */

    return (

        <Box
            sx={{
                minHeight: "100vh",
                bgcolor: darkMode
                    ? "#0B1220"
                    : "#F8FAFC",
                pb: 6,
            }}
        >

            <Container
                maxWidth="xl"
                sx={{ pt: 3 }}
            >

                <Stack spacing={3}>

                    {/* HEADER */}

                    <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        spacing={2}
                        flexWrap="wrap"
                        useFlexGap
                    >

                        <Typography
                            color="primary.main"
                            fontWeight={850}
                            variant="caption"
                            sx={{ letterSpacing: 1 }}
                        >
                            VID WMS
                        </Typography>

                        <Button
                            startIcon={<ArrowBackRounded />}
                            onClick={() => navigate("/")}
                            sx={{
                                textTransform: "none",
                            }}
                        >
                            Command Center
                        </Button>

                    </Stack>


                    {/* HERO */}

                    <Paper
                        elevation={0}
                        sx={{
                            p: { xs: 3, md: 5 },
                            borderRadius: 4,
                            color: "#FFFFFF",
                            background:
                                "linear-gradient(135deg, #0F172A 0%, #172554 55%, #1D4ED8 100%)",
                            overflow: "hidden",
                        }}
                    >

                        <Stack spacing={2}>

                            <SchoolRounded
                                sx={{
                                    fontSize: 48,
                                    color: "#93C5FD",
                                }}
                            />

                            <Typography
                                variant="overline"
                                fontWeight={800}
                                sx={{
                                    color: "#93C5FD",
                                    letterSpacing: 2,
                                }}
                            >
                                YOUR WAREHOUSE LEARNING CENTER
                            </Typography>

                            <Typography
                                component="h1"
                                sx={{
                                    fontSize: {
                                        xs: 40,
                                        md: 64,
                                    },
                                    lineHeight: 1.1,
                                    fontWeight: 900,
                                    letterSpacing: -2,
                                }}
                            >
                                Easy WMS
                            </Typography>

                            <Typography
                                variant="h5"
                                fontWeight={700}
                            >
                                Warehouse management made simple.
                            </Typography>

                            <Typography
                                sx={{
                                    color: "#CBD5E1",
                                    maxWidth: 720,
                                    lineHeight: 1.8,
                                }}
                            >
                                Whether this is your first day
                                in a warehouse or you are an
                                experienced supervisor, learn
                                warehouse management one
                                simple lesson at a time.
                            </Typography>

                            <Stack
                                direction="row"
                                spacing={1}
                                flexWrap="wrap"
                                useFlexGap
                            >

                                <Chip
                                    label={`${lessons.length} lessons`}
                                    sx={{
                                        bgcolor: "#FFFFFF20",
                                        color: "#FFFFFF",
                                    }}
                                />

                                <Chip
                                    label={`${integrations.length} integration guides`}
                                    sx={{
                                        bgcolor: "#FFFFFF20",
                                        color: "#FFFFFF",
                                    }}
                                />

                                <Chip
                                    label={`${dictionary.length} warehouse terms`}
                                    sx={{
                                        bgcolor: "#FFFFFF20",
                                        color: "#FFFFFF",
                                    }}
                                />

                            </Stack>

                            <Button
                                variant="contained"
                                size="large"
                                endIcon={<ArrowForwardRounded />}
                                onClick={() =>
                                    openLesson(
                                        lessons.find(
                                            (lesson) =>
                                                !completed.includes(
                                                    lesson.id
                                                )
                                        )?.id ?? lessons[0].id
                                    )
                                }
                                sx={{
                                    alignSelf: "flex-start",
                                    bgcolor: "#FFFFFF",
                                    color: "#1D4ED8",
                                    fontWeight: 800,
                                    textTransform: "none",
                                    borderRadius: 2,
                                    "&:hover": {
                                        bgcolor: "#DBEAFE",
                                    },
                                }}
                            >

                                {completed.length === 0
                                    ? "Start learning"
                                    : completed.length === lessons.length
                                        ? "Review lessons"
                                        : "Continue learning"}

                            </Button>

                        </Stack>

                    </Paper>


                    {/* PROGRESS */}

                    <Paper
                        variant="outlined"
                        sx={{
                            p: 2.5,
                            borderRadius: 3,
                        }}
                    >

                        <Stack spacing={1.5}>

                            <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                            >

                                <Box>

                                    <Typography
                                        fontWeight={800}
                                    >
                                        Your learning progress
                                    </Typography>

                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                    >
                                        {completed.length} of{" "}
                                        {lessons.length} lessons
                                        completed
                                    </Typography>

                                </Box>

                                <Typography
                                    variant="h5"
                                    color="primary.main"
                                    fontWeight={850}
                                >
                                    {Math.round(progress)}%
                                </Typography>

                            </Stack>

                            <LinearProgress
                                variant="determinate"
                                value={progress}
                                sx={{
                                    height: 10,
                                    borderRadius: 10,
                                }}
                            />

                            <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                            >

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Saved on this browser
                                </Typography>

                                <Button
                                    size="small"
                                    color="inherit"
                                    disabled={
                                        completed.length === 0
                                    }
                                    startIcon={
                                        <RestartAltRounded />
                                    }
                                    onClick={resetProgress}
                                >
                                    Reset
                                </Button>

                            </Stack>

                        </Stack>

                    </Paper>


                    {/* PAGE NAVIGATION */}

                    <Paper
                        variant="outlined"
                        sx={{
                            p: 1.25,
                            borderRadius: 3,
                        }}
                    >

                        <Stack
                            direction="row"
                            spacing={1}
                            flexWrap="wrap"
                            useFlexGap
                        >

                            {tabs.map((item) => (

                                <Button
                                    key={item.id}
                                    variant={
                                        tab === item.id
                                            ? "contained"
                                            : "text"
                                    }
                                    color={
                                        tab === item.id
                                            ? "primary"
                                            : "inherit"
                                    }
                                    startIcon={item.icon}
                                    onClick={() =>
                                        changeTab(item.id)
                                    }
                                    sx={{
                                        textTransform: "none",
                                        borderRadius: 2,
                                        fontWeight: 700,
                                    }}
                                >
                                    {item.label}
                                </Button>

                            ))}

                        </Stack>

                    </Paper>


                    {/* SEARCH */}

                    {tab !== "quiz" &&
                        !activeLesson && (

                        <TextField
                            fullWidth
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder={
                                tab === "dictionary"
                                    ? "Search warehouse terms..."
                                    : tab === "integrations"
                                        ? "Search WMS providers..."
                                        : tab === "faq"
                                            ? "Search help questions..."
                                            : "What would you like to learn?"
                            }
                            slotProps={{
                                input: {
                                    startAdornment: (
                                        <SearchRounded
                                            sx={{
                                                mr: 1.5,
                                                color: "text.secondary",
                                            }}
                                        />
                                    ),
                                    endAdornment: search ? (
                                        <Button
                                            size="small"
                                            onClick={() =>
                                                setSearch("")
                                            }
                                            aria-label="Clear search"
                                        >
                                            <CloseRounded />
                                        </Button>
                                    ) : undefined,
                                },
                            }}
                            sx={{
                                "& .MuiOutlinedInput-root": {
                                    borderRadius: 3,
                                    bgcolor: "background.paper",
                                },
                            }}
                        />

                    )}


                    {/* LEARNING CENTER */}

                    {tab === "learn" && (

                        <>

                            {activeLesson ? (

                                <LessonDetail
                                    lesson={activeLesson}
                                    completed={completed.includes(
                                        activeLesson.id
                                    )}
                                    onComplete={() =>
                                        completeLesson(
                                            activeLesson.id
                                        )
                                    }
                                    onBack={() =>
                                        setSelectedLesson(null)
                                    }
                                />

                            ) : (

                                <>

                                    {!normalizedSearch &&
                                        category === "all" && (

                                        <WarehouseFlow />

                                    )}

                                    <Stack
                                        direction="row"
                                        spacing={1}
                                        flexWrap="wrap"
                                        useFlexGap
                                    >

                                        {categories.map(
                                            (item) => (

                                                <Chip
                                                    key={item.id}
                                                    label={item.label}
                                                    variant={
                                                        category === item.id
                                                            ? "filled"
                                                            : "outlined"
                                                    }
                                                    color={
                                                        category === item.id
                                                            ? "primary"
                                                            : "default"
                                                    }
                                                    onClick={() =>
                                                        setCategory(
                                                            item.id
                                                        )
                                                    }
                                                />

                                            )
                                        )}

                                    </Stack>

                                    <Typography
                                        variant="h6"
                                        fontWeight={800}
                                    >
                                        {filteredLessons.length}{" "}
                                        learning modules
                                    </Typography>

                                    {filteredLessons.length === 0 && (

                                        <Alert severity="info">
                                            No matching lessons.
                                            Try searching for
                                            inventory, receiving,
                                            picking or warehouse.
                                        </Alert>

                                    )}

                                    <Box
                                        sx={{
                                            display: "grid",
                                            gridTemplateColumns: {
                                                xs: "1fr",
                                                sm: "repeat(2, minmax(0, 1fr))",
                                                lg: "repeat(3, minmax(0, 1fr))",
                                            },
                                            gap: 2,
                                        }}
                                    >

                                        {filteredLessons.map(
                                            (lesson) => {

                                                const config =
                                                    categories.find(
                                                        (item) =>
                                                            item.id ===
                                                            lesson.category
                                                    );

                                                const color =
                                                    config?.color ??
                                                    "#2563EB";

                                                const isCompleted =
                                                    completed.includes(
                                                        lesson.id
                                                    );

                                                return (

                                                    <Paper
                                                        key={lesson.id}
                                                        variant="outlined"
                                                        sx={{
                                                            p: 2.5,
                                                            borderRadius: 3,
                                                            display: "flex",
                                                            flexDirection: "column",
                                                            gap: 1.5,
                                                            transition:
                                                                "border-color 150ms, transform 150ms",
                                                            "&:hover": {
                                                                borderColor: color,
                                                                transform:
                                                                    "translateY(-2px)",
                                                            },
                                                            "@media (prefers-reduced-motion: reduce)": {
                                                                transition: "none",
                                                                "&:hover": {
                                                                    transform: "none",
                                                                },
                                                            },
                                                        }}
                                                    >

                                                        <Stack
                                                            direction="row"
                                                            justifyContent="space-between"
                                                            alignItems="center"
                                                        >

                                                            <Box
                                                                sx={{
                                                                    width: 46,
                                                                    height: 46,
                                                                    borderRadius: 2.5,
                                                                    display: "grid",
                                                                    placeItems: "center",
                                                                    bgcolor: alpha(
                                                                        color,
                                                                        0.12
                                                                    ),
                                                                    color,
                                                                }}
                                                            >
                                                                {config?.icon}
                                                            </Box>

                                                            {isCompleted && (

                                                                <CheckCircleRounded
                                                                    color="success"
                                                                />

                                                            )}

                                                        </Stack>

                                                        <Typography
                                                            variant="subtitle1"
                                                            fontWeight={850}
                                                        >
                                                            {lesson.title}
                                                        </Typography>

                                                        <Typography
                                                            variant="body2"
                                                            color="text.secondary"
                                                            sx={{
                                                                flex: 1,
                                                                lineHeight: 1.7,
                                                            }}
                                                        >
                                                            {lesson.description}
                                                        </Typography>

                                                        <Stack
                                                            direction="row"
                                                            spacing={1}
                                                            flexWrap="wrap"
                                                            useFlexGap
                                                        >

                                                            <Chip
                                                                label={`${lesson.minutes} min`}
                                                                size="small"
                                                                variant="outlined"
                                                            />

                                                            <Chip
                                                                label="Beginner"
                                                                size="small"
                                                                variant="outlined"
                                                            />

                                                        </Stack>

                                                        <Button
                                                            variant="outlined"
                                                            fullWidth
                                                            endIcon={
                                                                <ArrowForwardRounded />
                                                            }
                                                            onClick={() =>
                                                                openLesson(
                                                                    lesson.id
                                                                )
                                                            }
                                                            sx={{
                                                                textTransform: "none",
                                                                fontWeight: 700,
                                                                borderRadius: 2,
                                                            }}
                                                        >

                                                            {isCompleted
                                                                ? "Review lesson"
                                                                : "Start lesson"}

                                                        </Button>

                                                    </Paper>

                                                );

                                            }
                                        )}

                                    </Box>

                                </>

                            )}

                        </>

                    )}


                    {/* INTEGRATIONS */}

                    {tab === "integrations" && (

                        <Stack spacing={2}>

                            <SectionTitle
                                icon={<CableRounded />}
                                title="Connect your warehouse system"
                                description="Learn how external warehouse data can be connected."
                            />

                            <Alert severity="warning">
                                WMS connectors must be
                                configured and verified
                                separately. These educational
                                guides do not report live
                                integration status.
                            </Alert>

                            <Paper
                                variant="outlined"
                                sx={{
                                    p: 3,
                                    borderRadius: 3,
                                }}
                            >

                                <SectionTitle
                                    icon={<CloudUploadRounded />}
                                    title="How WMS integration works"
                                />

                                <Stack spacing={1.5}>

                                    {[
                                        "Existing warehouse management system",
                                        "Authorized API or file export",
                                        "Data mapping and validation",
                                        "Warehouse-specific Supabase records",
                                        "VID WMS visualization",
                                    ].map((stage, index) => (

                                        <Stack
                                            key={stage}
                                            spacing={1}
                                            alignItems="center"
                                        >

                                            <Paper
                                                variant="outlined"
                                                sx={{
                                                    width: "100%",
                                                    p: 1.75,
                                                    textAlign: "center",
                                                    borderRadius: 2,
                                                    bgcolor:
                                                        "action.hover",
                                                }}
                                            >

                                                <Typography
                                                    variant="body2"
                                                    fontWeight={800}
                                                >
                                                    {stage}
                                                </Typography>

                                            </Paper>

                                            {index < 4 && (

                                                <Typography
                                                    color="text.secondary"
                                                >
                                                    ↓
                                                </Typography>

                                            )}

                                        </Stack>

                                    ))}

                                </Stack>

                            </Paper>

                            {filteredIntegrations.map(
                                (integration) => (

                                    <IntegrationCard
                                        key={integration.name}
                                        integration={integration}
                                    />

                                )
                            )}

                            {filteredIntegrations.length === 0 && (

                                <Alert severity="info">
                                    No matching integration
                                    guides.
                                </Alert>

                            )}

                            <Alert
                                severity="info"
                                icon={<SecurityRounded />}
                            >
                                Never place external WMS
                                passwords, private API keys
                                or Supabase service-role
                                credentials in frontend code.
                            </Alert>

                        </Stack>

                    )}


                    {/* DICTIONARY */}

                    {tab === "dictionary" && (

                        <Stack spacing={2}>

                            <SectionTitle
                                icon={<MenuBookRounded />}
                                title="Warehouse dictionary"
                                description="Warehouse terminology explained in plain English."
                            />

                            <Typography
                                variant="body2"
                                color="text.secondary"
                            >
                                {filteredDictionary.length} terms
                                found
                            </Typography>

                            {filteredDictionary.map(
                                (item) => (

                                    <Paper
                                        key={item.term}
                                        variant="outlined"
                                        sx={{
                                            p: 2.5,
                                            borderRadius: 3,
                                        }}
                                    >

                                        <Stack spacing={1}>

                                            <Typography
                                                variant="h6"
                                                fontWeight={850}
                                                color="primary.main"
                                            >
                                                {item.term}
                                            </Typography>

                                            <Typography
                                                fontWeight={750}
                                            >
                                                {item.fullName}
                                            </Typography>

                                            <Typography
                                                sx={{
                                                    lineHeight: 1.7,
                                                }}
                                            >
                                                {item.definition}
                                            </Typography>

                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                            >
                                                Example: {item.example}
                                            </Typography>

                                        </Stack>

                                    </Paper>

                                )
                            )}

                            {filteredDictionary.length === 0 && (

                                <Alert severity="info">
                                    No matching warehouse terms.
                                </Alert>

                            )}

                        </Stack>

                    )}


                    {/* QUIZ */}

                    {tab === "quiz" && (

                        <KnowledgeQuiz />

                    )}


                    {/* FAQ */}

                    {tab === "faq" && (

                        <Stack spacing={2}>

                            <SectionTitle
                                icon={<HelpOutlineRounded />}
                                title="Frequently asked questions"
                                description="Simple answers to common warehouse system questions."
                            />

                            {filteredFaqs.map((item) => (

                                <Accordion
                                    key={item.question}
                                    disableGutters
                                    elevation={0}
                                    sx={{
                                        border: 1,
                                        borderColor: "divider",
                                        borderRadius:
                                            "12px !important",
                                        "&:before": {
                                            display: "none",
                                        },
                                    }}
                                >

                                    <AccordionSummary
                                        expandIcon={
                                            <ExpandMoreRounded />
                                        }
                                    >

                                        <Typography
                                            fontWeight={750}
                                        >
                                            {item.question}
                                        </Typography>

                                    </AccordionSummary>

                                    <AccordionDetails>

                                        <Typography
                                            sx={{
                                                lineHeight: 1.8,
                                            }}
                                        >
                                            {item.answer}
                                        </Typography>

                                    </AccordionDetails>

                                </Accordion>

                            ))}

                            {filteredFaqs.length === 0 && (

                                <Alert severity="info">
                                    No matching questions.
                                </Alert>

                            )}

                        </Stack>

                    )}


                    {/* STATUS GUIDE */}

                    {tab === "learn" &&
                        !activeLesson &&
                        !normalizedSearch && (

                        <Paper
                            variant="outlined"
                            sx={{
                                p: 3,
                                borderRadius: 3,
                            }}
                        >

                            <SectionTitle
                                icon={<MapRounded />}
                                title="Understanding warehouse map colors"
                                description="Learn what the recorded location statuses mean."
                            />

                            <Box
                                sx={{
                                    display: "grid",
                                    gridTemplateColumns: {
                                        xs: "1fr",
                                        sm: "repeat(2, minmax(0, 1fr))",
                                        lg: "repeat(3, minmax(0, 1fr))",
                                    },
                                    gap: 1.5,
                                }}
                            >

                                {warehouseStatuses.map(
                                    (status) => (

                                        <Paper
                                            key={status.name}
                                            variant="outlined"
                                            sx={{
                                                p: 2,
                                                borderRadius: 2,
                                                borderColor: alpha(
                                                    status.color,
                                                    0.4
                                                ),
                                            }}
                                        >

                                            <Stack
                                                direction="row"
                                                spacing={1.5}
                                                alignItems="flex-start"
                                            >

                                                <Box
                                                    sx={{
                                                        width: 32,
                                                        height: 32,
                                                        borderRadius: 1.5,
                                                        bgcolor: status.color,
                                                        flexShrink: 0,
                                                    }}
                                                />

                                                <Box>

                                                    <Typography
                                                        fontWeight={800}
                                                    >
                                                        {status.name}
                                                    </Typography>

                                                    <Typography
                                                        variant="body2"
                                                        color="text.secondary"
                                                    >
                                                        {status.description}
                                                    </Typography>

                                                </Box>

                                            </Stack>

                                        </Paper>

                                    )
                                )}

                            </Box>

                        </Paper>

                    )}


                    {/* QUICK ACCESS */}

                    <Paper
                        variant="outlined"
                        sx={{
                            p: 3,
                            borderRadius: 3,
                        }}
                    >

                        <SectionTitle
                            icon={<SettingsRounded />}
                            title="Explore VID WMS"
                            description="Open your warehouse tools."
                        />

                        <Box
                            sx={{
                                display: "grid",
                                gridTemplateColumns: {
                                    xs: "1fr",
                                    sm: "repeat(2, minmax(0, 1fr))",
                                    lg: "repeat(4, minmax(0, 1fr))",
                                },
                                gap: 1.5,
                            }}
                        >

                            {[
                                {
                                    title: "Warehouse map",
                                    route: "/map",
                                    icon: <MapRounded />,
                                },
                                {
                                    title: "Inventory search",
                                    route: "/search",
                                    icon: <QrCode2Rounded />,
                                },
                                {
                                    title: "Location intelligence",
                                    route: "/locations",
                                    icon: <VideocamRounded />,
                                },
                                {
                                    title: "Analytics",
                                    route: "/analytics",
                                    icon: <AnalyticsRounded />,
                                },
                                {
                                    title: "Exceptions",
                                    route: "/exceptions",
                                    icon: <WarningAmberRounded />,
                                },
                                {
                                    title: "Layout editor",
                                    route: "/editor",
                                    icon: <WarehouseRounded />,
                                },
                                {
                                    title: "System information",
                                    route: "/system",
                                    icon: <SettingsRounded />,
                                },
                                {
                                    title: "Your warehouses",
                                    route: "/warehouses",
                                    icon: <LocationOnRounded />,
                                },
                            ].map((item) => (

                                <Button
                                    key={item.route}
                                    variant="outlined"
                                    startIcon={item.icon}
                                    onClick={() =>
                                        navigate(item.route)
                                    }
                                    sx={{
                                        justifyContent: "flex-start",
                                        textTransform: "none",
                                        p: 1.5,
                                        borderRadius: 2,
                                    }}
                                >
                                    {item.title}
                                </Button>

                            ))}

                        </Box>

                    </Paper>


                    {/* FOOTER */}

                    <Divider />

                    <Stack
                        spacing={1}
                        alignItems="center"
                        sx={{ py: 2 }}
                    >

                        <SchoolRounded
                            color="primary"
                            sx={{ fontSize: 32 }}
                        />

                        <Typography fontWeight={850}>
                            Easy WMS
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                            textAlign="center"
                        >
                            Learn it. Understand it. Apply it.
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                            textAlign="center"
                            sx={{ maxWidth: 700 }}
                        >
                            Educational guidance by VID WMS
                            Intelligence. Actual warehouse
                            procedures, permissions and
                            WMS transactions depend on
                            your organization's approved
                            operating instructions.
                        </Typography>

                    </Stack>

                </Stack>

            </Container>

        </Box>

    );

}