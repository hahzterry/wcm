// ============================================================
// EASY WMS
// Enterprise SEO, Features, Pricing & Financial Calculators
// ============================================================

export const BRAND = {
    name: "EASY WMS",
    domain: "https://wms.video",
    tagline: "See your warehouse. Understand everything.",
    slogan: "Enterprise power. Simplified warehouse management.",
    description:
        "Visual-first enterprise warehouse management, operational intelligence and warehouse education.",
    currency: "USD",
    academyPath: "/help",
    pricingPath: "/pricing",
    comparisonPath: "/compare",
    roiPath: "/roi-calculator",
} as const;

// ============================================================
// TYPES
// ============================================================

export type FeatureStatus =
    | "Prototype"
    | "Established"
    | "Planned"
    | "Not verified";

export interface SEOPageData {
    title: string;
    description: string;
    heading: string;
    introduction: string;
    keyword: string;
    benefits: string[];
    competitor?: string;
    source?: string;
}

export interface Competitor {
    slug: string;
    name: string;
    strength: string;
    source: string;
    pricingModel: string;
    description: string;
}

export interface ComparisonFeature {
    category: string;
    feature: string;
    meaning: string;
    wcm: FeatureStatus;
    enterprise: FeatureStatus;
}

export interface EnterprisePlan {
    id: string;
    name: string;
    price: number;
    annualPrice: number;
    implementation: number;
    firstYearPrice: number;
    description: string;
    audience: string;
    contract: string;
    facilities: string;
    users: string;
    support: string;
    recommended: boolean;
    features: string[];
    plannedFeatures: string[];
    cta: string;
}

// ============================================================
// PRODUCT DEVELOPMENT DISCLOSURE
// ============================================================

export const productDisclosure = {
    status: "Development-stage platform",

    description:
        "EASY WMS is developing a visual-first enterprise warehouse management platform. Prototype capabilities require production validation before commercial deployment.",

    pricing:
        "Published pricing represents proposed starting prices for validated enterprise deployments.",

    integrations:
        "External WMS integrations require technical discovery, authorization, implementation and testing.",

    comparison:
        "Competitor capabilities represent general enterprise market capabilities. Individual vendor features must be independently verified.",

    savings:
        "Financial calculators provide illustrative estimates and do not guarantee operational savings.",

    video:
        "Location Video Intelligence is a planned capability designed to associate authorized video recordings with mapped warehouse storage locations.",
};

// ============================================================
// FEATURE STATUS INFORMATION
// ============================================================

export const featureStatusDetails = {
    Prototype: {
        label: "Prototype",
        description:
            "A development-stage capability that requires production validation.",
        color: "#2563EB",
        background: "#DBEAFE",
    },

    Established: {
        label: "Established",
        description:
            "A capability established within the enterprise WMS market.",
        color: "#15803D",
        background: "#DCFCE7",
    },

    Planned: {
        label: "Planned",
        description:
            "A proposed capability on the product development roadmap.",
        color: "#B45309",
        background: "#FEF3C7",
    },

    "Not verified": {
        label: "Not verified",
        description:
            "Availability has not been independently confirmed.",
        color: "#64748B",
        background: "#F1F5F9",
    },
} as const;

// ============================================================
// ENTERPRISE COMPETITORS
// ============================================================

export const competitors: Competitor[] = [
    {
        slug: "blue-yonder",
        name: "Blue Yonder",
        strength:
            "Enterprise warehouse execution, labor management, AI and automation.",
        source:
            "https://blueyonder.com/solutions/warehouse-management",
        pricingModel:
            "Custom enterprise quotation",
        description:
            "An established enterprise supply chain and warehouse management platform.",
    },

    {
        slug: "jda",
        name: "JDA",
        strength:
            "Established warehouse management workflows and enterprise distribution operations.",
        source:
            "https://blueyonder.com/solutions/warehouse-management",
        pricingModel:
            "Custom enterprise quotation",
        description:
            "The legacy JDA warehouse management product family associated with Blue Yonder.",
    },

    {
        slug: "manhattan",
        name: "Manhattan Active WM",
        strength:
            "Unified fulfillment, distribution, labor and warehouse automation.",
        source:
            "https://www.manh.com/",
        pricingModel:
            "Custom enterprise quotation",
        description:
            "Enterprise warehouse management designed for complex fulfillment and distribution networks.",
    },

    {
        slug: "sap-ewm",
        name: "SAP EWM",
        strength:
            "Warehouse execution integrated with enterprise business processes.",
        source:
            "https://www.sap.com/",
        pricingModel:
            "Custom enterprise licensing",
        description:
            "Extended warehouse management integrated with the SAP enterprise ecosystem.",
    },

    {
        slug: "oracle",
        name: "Oracle WMS",
        strength:
            "Cloud warehouse management and enterprise fulfillment.",
        source:
            "https://www.oracle.com/",
        pricingModel:
            "Enterprise cloud licensing",
        description:
            "Cloud-based warehouse management supporting inventory, fulfillment and distribution.",
    },

    {
        slug: "infor",
        name: "Infor WMS",
        strength:
            "Warehouse execution, inventory and distribution management.",
        source:
            "https://www.infor.com/",
        pricingModel:
            "Custom enterprise quotation",
        description:
            "Enterprise warehouse management supporting complex distribution operations.",
    },

    {
        slug: "mecalux",
        name: "Mecalux Easy WMS",
        strength:
            "End-to-end warehouse management and automation.",
        source:
            "https://www.mecalux.com/software/warehouse-management-system-wms",
        pricingModel:
            "Custom quotation",
        description:
            "An independently developed warehouse management product from Mecalux.",
    },
];

// ============================================================
// SIDE-BY-SIDE FEATURE COMPARISON
// ============================================================

export const comparisonFeatures: ComparisonFeature[] = [
    {
        category: "Visual experience",
        feature: "Interactive warehouse map",
        meaning:
            "See where products, racks and storage locations are.",
        wcm: "Prototype",
        enterprise: "Established",
    },

    {
        category: "Visual experience",
        feature: "Drag-and-drop layout designer",
        meaning:
            "Design warehouse layouts visually without writing code.",
        wcm: "Prototype",
        enterprise: "Not verified",
    },

    {
        category: "Visual experience",
        feature: "Color-coded locations",
        meaning:
            "Understand storage conditions and location availability at a glance.",
        wcm: "Prototype",
        enterprise: "Not verified",
    },

    {
        category: "Visual experience",
        feature: "Interactive location details",
        meaning:
            "Select a storage location to review its inventory and operational information.",
        wcm: "Prototype",
        enterprise: "Established",
    },

    {
        category: "Visual experience",
        feature: "Warehouse map zoom and navigation",
        meaning:
            "Explore large warehouse layouts using interactive map controls.",
        wcm: "Prototype",
        enterprise: "Not verified",
    },

    {
        category: "Visual experience",
        feature: "Warehouse zones and annotations",
        meaning:
            "Identify receiving areas, storage zones and other operational spaces.",
        wcm: "Prototype",
        enterprise: "Not verified",
    },

    {
        category: "Inventory",
        feature: "Universal inventory search",
        meaning:
            "Find products, racks, suppliers and storage locations.",
        wcm: "Prototype",
        enterprise: "Established",
    },

    {
        category: "Inventory",
        feature: "Inventory management",
        meaning:
            "Track recorded products, inventory quantities and storage assignments.",
        wcm: "Prototype",
        enterprise: "Established",
    },

    {
        category: "Inventory",
        feature: "Rack management",
        meaning:
            "Identify storage racks and their assigned warehouse locations.",
        wcm: "Prototype",
        enterprise: "Established",
    },

    {
        category: "Inventory",
        feature: "Supplier information",
        meaning:
            "Review supplier information associated with inventory records.",
        wcm: "Prototype",
        enterprise: "Established",
    },

    {
        category: "Inventory",
        feature: "Cycle counting",
        meaning:
            "Verify physical inventory against system records.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Inventory",
        feature: "Barcode and QR scanning",
        meaning:
            "Identify inventory and locations using machine-readable labels.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Inventory",
        feature: "Inventory reconciliation",
        meaning:
            "Investigate and resolve differences between physical and recorded inventory.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Operations",
        feature: "Transport task management",
        meaning:
            "Coordinate recorded warehouse inventory movements.",
        wcm: "Prototype",
        enterprise: "Established",
    },

    {
        category: "Operations",
        feature: "Visual movement arrows",
        meaning:
            "See where inventory is scheduled to move on a warehouse map.",
        wcm: "Prototype",
        enterprise: "Not verified",
    },

    {
        category: "Operations",
        feature: "Transport task status tracking",
        meaning:
            "Understand whether a recorded movement is pending, executing or experiencing an exception.",
        wcm: "Prototype",
        enterprise: "Established",
    },

    {
        category: "Operations",
        feature: "Receiving and putaway",
        meaning:
            "Receive products and assign appropriate storage locations.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Operations",
        feature: "Picking and packing",
        meaning:
            "Prepare products for customer orders.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Operations",
        feature: "Shipping management",
        meaning:
            "Manage products leaving the warehouse.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Operations",
        feature: "Automated replenishment",
        meaning:
            "Keep picking locations stocked with inventory.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Operations",
        feature: "Returns management",
        meaning:
            "Process returned products and determine their next destination.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Operations",
        feature: "Order management",
        meaning:
            "Coordinate warehouse fulfillment activities associated with customer orders.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Operations",
        feature: "Labor management",
        meaning:
            "Measure and coordinate warehouse employee productivity.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Video intelligence",
        feature: "Location-specific video reels",
        meaning:
            "Review authorized footage associated with an individual mapped storage location.",
        wcm: "Planned",
        enterprise: "Not verified",
    },

    {
        category: "Video intelligence",
        feature: "Warehouse video evidence",
        meaning:
            "Use authorized video recordings to support operational investigations.",
        wcm: "Planned",
        enterprise: "Not verified",
    },

    {
        category: "Video intelligence",
        feature: "Visual storage condition verification",
        meaning:
            "Review recorded storage conditions before conducting a physical investigation.",
        wcm: "Planned",
        enterprise: "Not verified",
    },

    {
        category: "Video intelligence",
        feature: "Location video history",
        meaning:
            "Review previous recordings associated with a storage location.",
        wcm: "Planned",
        enterprise: "Not verified",
    },

    {
        category: "Video intelligence",
        feature: "Video-assisted shift handovers",
        meaning:
            "Share authorized visual information about storage locations between shifts.",
        wcm: "Planned",
        enterprise: "Not verified",
    },

    {
        category: "Intelligence",
        feature: "Exception visualization",
        meaning:
            "Identify recorded warehouse problems and task exceptions.",
        wcm: "Prototype",
        enterprise: "Established",
    },

    {
        category: "Intelligence",
        feature: "Warehouse analytics",
        meaning:
            "Understand warehouse activity using operational metrics.",
        wcm: "Prototype",
        enterprise: "Established",
    },

    {
        category: "Intelligence",
        feature: "Historical activity replay",
        meaning:
            "Review previous warehouse movements and operational events.",
        wcm: "Planned",
        enterprise: "Not verified",
    },

    {
        category: "Intelligence",
        feature: "AI warehouse assistant",
        meaning:
            "Ask plain-English questions about warehouse information.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Intelligence",
        feature: "Storage optimization",
        meaning:
            "Improve where products are stored to support efficient operations.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Intelligence",
        feature: "Robotics integration",
        meaning:
            "Coordinate supported automated warehouse equipment.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Intelligence",
        feature: "Predictive exception intelligence",
        meaning:
            "Identify potential operational problems using historical information.",
        wcm: "Planned",
        enterprise: "Not verified",
    },

    {
        category: "Education",
        feature: "Built-in warehouse lessons",
        meaning:
            "Learn warehouse management concepts directly through the platform.",
        wcm: "Prototype",
        enterprise: "Not verified",
    },

    {
        category: "Education",
        feature: "Warehouse terminology guide",
        meaning:
            "Understand unfamiliar warehouse terms without specialized training.",
        wcm: "Prototype",
        enterprise: "Not verified",
    },

    {
        category: "Education",
        feature: "Warehouse knowledge quizzes",
        meaning:
            "Test your understanding of warehouse management fundamentals.",
        wcm: "Prototype",
        enterprise: "Not verified",
    },

    {
        category: "Education",
        feature: "Free warehouse learning academy",
        meaning:
            "Access educational warehouse management content without purchasing enterprise software.",
        wcm: "Prototype",
        enterprise: "Not verified",
    },

    {
        category: "Enterprise",
        feature: "Multi-warehouse access",
        meaning:
            "Access multiple authorized warehouse facilities.",
        wcm: "Prototype",
        enterprise: "Established",
    },

    {
        category: "Enterprise",
        feature: "Role-based permissions",
        meaning:
            "Control who can access warehouse functions and information.",
        wcm: "Prototype",
        enterprise: "Established",
    },

    {
        category: "Enterprise",
        feature: "Cloud authentication",
        meaning:
            "Authenticate users before accessing authorized warehouse workspaces.",
        wcm: "Prototype",
        enterprise: "Established",
    },

    {
        category: "Enterprise",
        feature: "External WMS connectors",
        meaning:
            "Connect supported data from another warehouse management system.",
        wcm: "Planned",
        enterprise: "Not verified",
    },

    {
        category: "Enterprise",
        feature: "CSV and Excel integration",
        meaning:
            "Import supported warehouse spreadsheet information.",
        wcm: "Planned",
        enterprise: "Not verified",
    },

    {
        category: "Enterprise",
        feature: "Operational audit history",
        meaning:
            "Track changes made to warehouse records.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Enterprise",
        feature: "Disaster recovery",
        meaning:
            "Recover warehouse services and information following infrastructure failures.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Enterprise",
        feature: "Enterprise service-level agreements",
        meaning:
            "Define contractual service availability and support commitments.",
        wcm: "Planned",
        enterprise: "Established",
    },

    {
        category: "Enterprise",
        feature: "Dedicated enterprise support",
        meaning:
            "Provide contracted technical assistance for enterprise deployments.",
        wcm: "Planned",
        enterprise: "Established",
    },
];

// ============================================================
// COMPARISON STATISTICS
// ============================================================

export const comparisonStatistics = {
    totalFeatures: comparisonFeatures.length,

    prototypeFeatures: comparisonFeatures.filter(
        (feature) => feature.wcm === "Prototype"
    ).length,

    plannedFeatures: comparisonFeatures.filter(
        (feature) => feature.wcm === "Planned"
    ).length,

    establishedMarketFeatures: comparisonFeatures.filter(
        (feature) => feature.enterprise === "Established"
    ).length,

    unverifiedMarketFeatures: comparisonFeatures.filter(
        (feature) => feature.enterprise === "Not verified"
    ).length,

    categories: [
        ...new Set(
            comparisonFeatures.map(
                (feature) => feature.category
            )
        ),
    ],
};

// ============================================================
// PRODUCT FEATURE SEO PAGES
// ============================================================

export const featurePages: Record<string, SEOPageData> = {
    "warehouse-map": {
        title:
            "Interactive Warehouse Mapping Software",

        description:
            "Explore EASY WMS interactive warehouse maps, storage locations, inventory visibility and color-coded warehouse operations.",

        heading:
            "See Your Warehouse. Understand Everything.",

        introduction:
            "EASY WMS transforms warehouse location records into an interactive visual floor plan designed to make warehouse information easier to understand.",

        keyword:
            "Interactive warehouse mapping software",

        benefits: [
            "Visual storage locations",
            "Color-coded location conditions",
            "Search and highlight inventory",
            "Zoom and navigate warehouse layouts",
            "Visualize recorded inventory movements",
            "Understand warehouse zones",
            "Inspect individual storage locations",
        ],
    },

    "inventory-management": {
        title:
            "Visual Inventory Management Software",

        description:
            "Explore warehouse inventory, product quantities, racks, suppliers and storage locations with EASY WMS.",

        heading:
            "Find Inventory Without the Guesswork",

        introduction:
            "Understand where inventory is recorded and how it relates to racks, products, suppliers and storage locations through an accessible visual interface.",

        keyword:
            "Visual inventory management software",

        benefits: [
            "Search product codes",
            "Review inventory quantities",
            "Identify assigned racks",
            "Explore supplier information",
            "Inspect storage location records",
            "Understand inventory assignments",
            "Investigate recorded inventory discrepancies",
        ],
    },

    "location-video": {
        title:
            "Warehouse Location Video Intelligence",

        description:
            "Discover planned location-specific warehouse video capabilities for inventory investigations, storage verification and operational evidence.",

        heading:
            "Give Every Storage Location a Visual History",

        introduction:
            "EASY WMS is developing Location Video Intelligence to associate authorized video recordings with individual mapped warehouse storage locations.",

        keyword:
            "Warehouse location video management",

        benefits: [
            "Planned location-specific video reels",
            "Visual evidence for investigations",
            "Document storage conditions",
            "Support shift handovers",
            "Review recorded warehouse events",
            "Support remote operational troubleshooting",
            "Associate footage with warehouse location codes",
            "Support inventory discrepancy investigations",
        ],
    },

    "transport-tasks": {
        title:
            "Visual Warehouse Task Management",

        description:
            "Explore warehouse transport tasks, inventory movements, source locations and destinations with EASY WMS.",

        heading:
            "Understand Where Inventory Is Moving",

        introduction:
            "Visualize recorded transport tasks instead of relying exclusively on lists of warehouse location codes.",

        keyword:
            "Warehouse task management software",

        benefits: [
            "Visual movement arrows",
            "Source and destination locations",
            "Task status visibility",
            "Transport exception review",
            "Rack movement coordination",
            "Visual task investigation",
        ],
    },

    exceptions: {
        title:
            "Warehouse Exception Management Software",

        description:
            "Identify recorded warehouse exceptions, task conflicts and unassigned racks with EASY WMS.",

        heading:
            "Find Warehouse Problems Faster",

        introduction:
            "Explore operational exceptions through warehouse location information and transport task records.",

        keyword:
            "Warehouse exception management",

        benefits: [
            "Task exception visibility",
            "Unassigned rack identification",
            "Location condition indicators",
            "Inventory investigation",
            "Transport task details",
            "Visual operational troubleshooting",
        ],
    },

    analytics: {
        title:
            "Visual Warehouse Analytics Software",

        description:
            "Explore warehouse metrics, inventory information and operational visibility with EASY WMS.",

        heading:
            "Warehouse Data Everyone Can Understand",

        introduction:
            "Make recorded warehouse activity easier to interpret through accessible operational metrics and visual information.",

        keyword:
            "Warehouse analytics software",

        benefits: [
            "Warehouse overview metrics",
            "Transport task counts",
            "Inventory summaries",
            "Location visibility",
            "Operational exception counts",
            "Planned advanced operational reporting",
        ],
    },

    "layout-designer": {
        title:
            "Drag-and-Drop Warehouse Layout Designer",

        description:
            "Design interactive warehouse layouts with visual storage locations, annotations and zones using EASY WMS.",

        heading:
            "Design Your Warehouse Without Coding",

        introduction:
            "Create and modify warehouse floor plans using a visual layout editor designed to simplify warehouse configuration.",

        keyword:
            "Warehouse layout design software",

        benefits: [
            "Drag-and-drop storage locations",
            "Warehouse zones",
            "Text annotations",
            "Grid alignment",
            "Visual layout editing",
            "Warehouse floor plan visualization",
        ],
    },

    "multi-warehouse": {
        title:
            "Multi-Warehouse Management Software",

        description:
            "Explore authorized warehouse workspaces and centralized facility access with EASY WMS.",

        heading:
            "Multiple Warehouses. One Accessible Workspace.",

        introduction:
            "Access authorized facilities through a centralized warehouse workspace designed for growing distribution networks.",

        keyword:
            "Multi-warehouse management software",

        benefits: [
            "Facility selection",
            "Cloud authentication",
            "Warehouse workspace creation",
            "Warehouse access controls",
            "Centralized facility navigation",
            "Planned cross-facility operational analytics",
        ],
    },

    "ai-warehouse-assistant": {
        title:
            "AI Warehouse Assistant Software",

        description:
            "Explore the planned EASY WMS AI assistant for plain-English warehouse information and operational intelligence.",

        heading:
            "Ask Your Warehouse a Question",

        introduction:
            "The planned EASY WMS AI assistant is intended to make authorized warehouse information easier to explore without requiring specialized database knowledge.",

        keyword:
            "AI warehouse management software",

        benefits: [
            "Planned plain-English warehouse queries",
            "Planned inventory information assistance",
            "Planned operational exception explanations",
            "Planned warehouse reporting assistance",
            "Planned warehouse terminology support",
        ],
    },

    "warehouse-replay": {
        title:
            "Warehouse Historical Activity Replay",

        description:
            "Explore planned warehouse activity replay for inventory movements, operational events and warehouse investigations.",

        heading:
            "Understand What Happened Inside Your Warehouse",

        introduction:
            "EASY WMS is planning historical activity replay to help authorized users review recorded warehouse movements and operational events.",

        keyword:
            "Warehouse activity replay software",

        benefits: [
            "Planned historical inventory movement review",
            "Planned operational event timelines",
            "Planned warehouse incident investigation",
            "Planned location activity history",
            "Planned video evidence association",
        ],
    },

    "storage-optimization": {
        title:
            "Warehouse Storage Optimization Software",

        description:
            "Explore planned EASY WMS storage optimization for warehouse space utilization and inventory placement.",

        heading:
            "Make Better Use of Every Storage Location",

        introduction:
            "EASY WMS plans to support storage optimization through warehouse location information, inventory characteristics and operational activity.",

        keyword:
            "Warehouse storage optimization software",

        benefits: [
            "Planned storage utilization analysis",
            "Planned inventory placement recommendations",
            "Planned warehouse capacity reporting",
            "Planned location compatibility analysis",
            "Planned operational movement optimization",
        ],
    },

    "barcode-scanning": {
        title:
            "Warehouse Barcode and QR Scanning Software",

        description:
            "Explore planned EASY WMS barcode and QR scanning capabilities for inventory and warehouse locations.",

        heading:
            "Identify Warehouse Inventory With a Scan",

        introduction:
            "Planned barcode and QR scanning capabilities will support identification of warehouse inventory, racks and mapped storage locations.",

        keyword:
            "Warehouse barcode scanning software",

        benefits: [
            "Planned inventory label scanning",
            "Planned warehouse location scanning",
            "Planned rack identification",
            "Planned mobile warehouse workflows",
            "Planned inventory verification",
        ],
    },
};

// ============================================================
// GENERAL MARKETING & SEO PAGES
// ============================================================

export const generalPages: Record<string, SEOPageData> = {
    compare: {
        title:
            "EASY WMS vs Enterprise Warehouse Management Software",

        description:
            "Compare EASY WMS with Blue Yonder, JDA, Manhattan, SAP EWM, Oracle WMS, Infor and Mecalux.",

        heading:
            "Compare Enterprise Warehouse Management Software",

        introduction:
            "Understand warehouse software features, operational value, development status and enterprise ownership costs in plain English, regardless of your warehouse experience.",

        keyword:
            "Enterprise warehouse management software comparison",

        benefits: [
            "Side-by-side feature comparisons",
            "Understand visual warehouse tools",
            "Review prototype and planned capabilities",
            "Compare enterprise pricing models",
            "Evaluate enterprise implementation requirements",
            "Estimate potential business value",
            "Calculate potential ownership costs",
        ],
    },

    features: {
        title:
            "EASY WMS Enterprise Software Features",

        description:
            "Explore visual warehouse maps, inventory search, transport tasks, warehouse education and planned advanced intelligence.",

        heading:
            "Enterprise Warehouse Management Made Understandable",

        introduction:
            "Explore a visual-first approach to warehouse management designed for both experienced professionals and people who are new to warehouse operations.",

        keyword:
            "Enterprise warehouse management software features",

        benefits: [
            "Interactive warehouse maps",
            "Universal inventory search",
            "Visual transport task management",
            "Warehouse education",
            "Cloud warehouse workspaces",
            "Planned Location Video Intelligence",
            "Planned AI warehouse assistance",
        ],
    },

    integrations: {
        title:
            "Enterprise Warehouse Management System Integrations",

        description:
            "Explore planned EASY WMS integrations for Blue Yonder, JDA, Manhattan, SAP, Oracle, Infor, custom APIs and spreadsheets.",

        heading:
            "Make Existing Warehouse Data Easier to Understand",

        introduction:
            "EASY WMS is designed around normalized warehouse data. External connectors require authorization, implementation, configuration and validation.",

        keyword:
            "Enterprise WMS integration software",

        benefits: [
            "Planned Blue Yonder and JDA connector",
            "Planned Manhattan connector",
            "Planned SAP EWM connector",
            "Planned Oracle WMS connector",
            "Planned Infor connector",
            "Planned custom API integration",
            "Planned CSV and Excel imports",
        ],
    },

    "why-wcm": {
        title:
            "Why EASY WMS | Easy-to-Use Enterprise Warehouse Software",

        description:
            "Discover a visual-first approach to warehouse management designed for beginners and experienced warehouse professionals.",

        heading:
            "Enterprise Power. Simplified Warehouse Management.",

        introduction:
            "Warehouse information should be understandable without memorizing complicated terminology or navigating unnecessarily complex screens.",

        keyword:
            "Easy-to-use enterprise warehouse management software",

        benefits: [
            "Plain-English explanations",
            "Visual warehouse navigation",
            "Searchable inventory information",
            "Built-in warehouse education",
            "Accessible operational visibility",
            "Transparent proposed enterprise pricing",
            "Planned location-specific video intelligence",
        ],
    },

    "warehouse-management-for-beginners": {
        title:
            "Warehouse Management for Beginners | EASY WMS Academy",

        description:
            "Learn warehouse management basics including receiving, putaway, inventory, picking, packing and shipping.",

        heading:
            "Learn Warehouse Management From the Beginning",

        introduction:
            "A warehouse management system helps businesses organize, track and move products through a facility. EASY WMS Academy explains these concepts in plain English.",

        keyword:
            "Warehouse management for beginners",

        benefits: [
            "Understand warehouse terminology",
            "Learn receiving and putaway",
            "Understand inventory control",
            "Learn picking and packing",
            "Understand shipping and returns",
            "Explore warehouse management examples",
            "Test your warehouse knowledge",
        ],
    },

    "warehouse-management-for-small-business": {
        title:
            "Warehouse Management Software for Growing Businesses",

        description:
            "Explore EASY WMS visual warehouse management tools for growing businesses and regional warehouse operations.",

        heading:
            "Make Your Growing Warehouse Easier to Manage",

        introduction:
            "Explore warehouse visibility and inventory organization before investing in more complex enterprise operational systems.",

        keyword:
            "Warehouse management software for growing businesses",

        benefits: [
            "Visual inventory organization",
            "Warehouse layout design",
            "Product search",
            "Accessible warehouse education",
            "Centralized warehouse information",
            "Professional enterprise deployment options",
        ],
    },

    "warehouse-management-for-3pl": {
        title:
            "Enterprise Warehouse Management Software for 3PL Providers",

        description:
            "Explore EASY WMS visual warehouse intelligence and multi-facility visibility for third-party logistics providers.",

        heading:
            "Make Complex Logistics Easier to Understand",

        introduction:
            "Explore warehouse information across authorized facilities through a visual workspace designed for distribution and logistics operations.",

        keyword:
            "3PL warehouse management software",

        benefits: [
            "Multi-facility visibility",
            "Inventory search",
            "Warehouse exception review",
            "Warehouse layout visualization",
            "Planned operational integrations",
            "Planned location video intelligence",
            "Enterprise deployment planning",
        ],
    },

    pricing: {
        title:
            "Enterprise WMS Pricing | EASY WMS",

        description:
            "Explore proposed EASY WMS enterprise licensing from $60,000 annually, implementation costs, integration pricing and total cost of ownership.",

        heading:
            "Enterprise Power. Transparent Pricing.",

        introduction:
            "EASY WMS is designed to compete on operational value, ease of use and total cost of ownership. Proposed annual enterprise licensing starts at $60,000, subject to validated deployment requirements.",

        keyword:
            "Enterprise warehouse management software pricing",

        benefits: [
            "Professional licensing from $60,000 annually",
            "Business licensing from $180,000 annually",
            "Enterprise licensing from $420,000 annually",
            "Global Enterprise licensing from $900,000 annually",
            "Transparent implementation estimates",
            "Competitive quotation evaluation",
            "Enterprise ROI calculations",
            "Three-year and five-year ownership estimates",
        ],
    },

    "roi-calculator": {
        title:
            "Warehouse Management ROI Calculator | EASY WMS",

        description:
            "Calculate potential warehouse productivity savings, implementation costs, break-even requirements and enterprise software return on investment.",

        heading:
            "Calculate the Potential Value of EASY WMS",

        introduction:
            "Estimate the financial impact of warehouse productivity improvements using your employee count, labor costs, expected time savings and software deployment expenses.",

        keyword:
            "Warehouse management ROI calculator",

        benefits: [
            "Calculate annual employee hours recovered",
            "Estimate realized labor productivity value",
            "Calculate first-year net value",
            "Calculate potential return on investment",
            "Estimate implementation payback",
            "Calculate daily break-even time savings",
            "Compare warehouse software ownership costs",
        ],
    },

    "total-cost-of-ownership": {
        title:
            "Enterprise WMS Total Cost of Ownership Calculator",

        description:
            "Estimate the complete cost of enterprise warehouse software, including licensing, implementation, integration, training, support and video infrastructure.",

        heading:
            "Understand the Complete Cost of Warehouse Software",

        introduction:
            "Enterprise warehouse software costs extend beyond the initial subscription. Evaluate implementation, migration, training, integration and recurring expenses over multiple years.",

        keyword:
            "Warehouse management total cost of ownership",

        benefits: [
            "First-year deployment cost",
            "Annual recurring software expenses",
            "Three-year ownership cost",
            "Five-year ownership cost",
            "Implementation and integration estimates",
            "Video infrastructure and storage expenses",
            "Annual cost increase scenarios",
        ],
    },

    "enterprise-warehouse-management": {
        title:
            "Enterprise Warehouse Management Software | EASY WMS",

        description:
            "Explore EASY WMS enterprise warehouse management, visual intelligence, multi-warehouse access and planned operational integrations.",

        heading:
            "Enterprise Warehouse Intelligence Without Unnecessary Complexity",

        introduction:
            "EASY WMS is developing an accessible enterprise warehouse management experience combining visual operational information, warehouse education and planned advanced intelligence.",

        keyword:
            "Enterprise warehouse management software",

        benefits: [
            "Visual warehouse command center",
            "Multi-warehouse workspace access",
            "Warehouse inventory visibility",
            "Visual transport management",
            "Planned enterprise integrations",
            "Planned location video intelligence",
            "Enterprise commercial planning",
        ],
    },

    "warehouse-video-management": {
        title:
            "Warehouse Video Management Software | EASY WMS",

        description:
            "Explore planned warehouse video intelligence connecting authorized recordings with individual mapped warehouse storage locations.",

        heading:
            "See More Than Warehouse Data",

        introduction:
            "EASY WMS is developing a location-centered approach to warehouse video management that associates authorized recordings with specific mapped storage locations.",

        keyword:
            "Warehouse video management software",

        benefits: [
            "Planned location-specific video recordings",
            "Planned video evidence management",
            "Planned warehouse location video history",
            "Planned operational investigation assistance",
            "Planned visual storage verification",
            "Planned authorized video access controls",
        ],
    },

    "warehouse-management-training": {
        title:
            "Free Warehouse Management Training | EASY WMS Academy",

        description:
            "Learn warehouse management concepts, terminology and enterprise warehouse operations through EASY WMS Academy.",

        heading:
            "Warehouse Management Education for Everyone",

        introduction:
            "EASY WMS Academy is designed to help new warehouse employees, analysts and experienced professionals understand warehouse management concepts.",

        keyword:
            "Free warehouse management training",

        benefits: [
            "Warehouse management fundamentals",
            "Inventory management education",
            "Warehouse terminology",
            "Receiving and putaway concepts",
            "Picking and packing concepts",
            "Shipping and returns concepts",
            "Enterprise warehouse integration education",
        ],
    },
};

// Preserve the existing page key while providing the new brand URL.

generalPages["why-easy-wms"] =
    generalPages["why-wcm"];

// ============================================================
// INDIVIDUAL COMPETITOR SEO PAGES
// ============================================================

export const competitorPages: Record<string, SEOPageData> =
    Object.fromEntries(
        competitors.map((competitor) => [
            competitor.slug,
            {
                title:
                    `EASY WMS vs ${competitor.name} | Enterprise WMS Comparison`,

                description:
                    `Compare EASY WMS and ${competitor.name}. Explore warehouse features, visual intelligence, enterprise pricing and ownership costs.`,

                heading:
                    `EASY WMS vs ${competitor.name}`,

                introduction:
                    `${competitor.name} is an established warehouse software offering. EASY WMS is developing a visual-first alternative focused on accessible warehouse information, operational intelligence and planned location-specific video capabilities.`,

                keyword:
                    `${competitor.name} alternative`,

                competitor:
                    competitor.name,

                source:
                    competitor.source,

                benefits: [
                    "Compare warehouse management capabilities",
                    "Understand visual warehouse intelligence",
                    "Review product development status",
                    "Evaluate warehouse education tools",
                    "Explore planned location video intelligence",
                    "Compare equivalent enterprise quotations",
                    "Calculate potential ownership costs",
                    "Evaluate implementation requirements",
                ],
            },
        ])
    );

// ============================================================
// ENTERPRISE PRICING POLICY
// ============================================================

export const competitivePricing = {
    targetDiscount: 30,
    minimumTargetDiscount: 20,
    maximumTargetDiscount: 35,

    minimumContractYears: 1,
    maximumContractYears: 5,

    currency: "USD",

    positioning:
        "Premium enterprise software with competitive ownership costs.",

    disclaimer:
        "Competitive pricing targets apply only to equivalent validated deployment scopes. Actual savings depend on customer quotations, licensed capabilities, facility allowances, transaction volumes and contractual support commitments.",
};

// ============================================================
// PROFESSIONAL PLAN
// ============================================================

const professionalFeatures = [
    "Interactive warehouse command center",
    "Visual inventory management",
    "Drag-and-drop warehouse layout designer",
    "Universal warehouse search",
    "Color-coded storage locations",
    "Warehouse zones and annotations",
    "Transport task visualization",
    "Rack and location management",
    "Warehouse operational metrics",
    "EASY WMS Academy",
    "Cloud authentication",
];

const professionalPlannedFeatures = [
    "Production warehouse data persistence",
    "CSV and Excel integration",
    "Barcode and QR scanning",
    "Operational audit history",
    "Production inventory management workflows",
];

// ============================================================
// BUSINESS PLAN
// ============================================================

const businessFeatures = [
    ...professionalFeatures,

    "Warehouse exception visualization",
    "Advanced inventory search",
    "Transport task management",
    "Inventory investigation tools",
    "Advanced location information",
    "Multi-facility workspace access",
];

const businessPlannedFeatures = [
    ...professionalPlannedFeatures,

    "Location Video Intelligence",
    "Location-specific video reels",
    "Warehouse video evidence",
    "External WMS data integration",
    "Advanced warehouse analytics",
    "Receiving and putaway",
    "Cycle counting",
    "Inventory reconciliation",
    "Priority enterprise support",
];

// ============================================================
// ENTERPRISE PLAN
// ============================================================

const enterpriseFeatures = [
    ...businessFeatures,

    "Multi-warehouse workspace management",
    "Warehouse access controls",
    "Centralized warehouse visibility",
];

const enterprisePlannedFeatures = [
    ...businessPlannedFeatures,

    "Blue Yonder and JDA integration",
    "Manhattan WMS integration",
    "SAP EWM integration",
    "Oracle WMS integration",
    "Infor WMS integration",
    "Historical warehouse activity replay",
    "AI warehouse assistant",
    "Advanced location video intelligence",
    "Picking and packing",
    "Shipping management",
    "Automated replenishment",
    "Returns management",
    "Order management",
    "Labor management",
    "Advanced operational audit history",
    "Dedicated technical account management",
];

// ============================================================
// GLOBAL ENTERPRISE PLAN
// ============================================================

const globalEnterpriseFeatures = [
    ...enterpriseFeatures,
];

const globalEnterprisePlannedFeatures = [
    ...enterprisePlannedFeatures,

    "Global warehouse network intelligence",
    "Custom enterprise integrations",
    "Dedicated infrastructure options",
    "Advanced AI warehouse intelligence",
    "Warehouse robotics integration",
    "Advanced storage optimization",
    "Predictive exception intelligence",
    "Global operational reporting",
    "Custom video infrastructure",
    "Advanced security and governance",
    "Disaster recovery commitments",
    "Contractual service-level agreements",
    "24/7 enterprise technical support",
];

// ============================================================
// ENTERPRISE PLAN FACTORY
// ============================================================

function createPlan(
    plan: Omit<
        EnterprisePlan,
        "annualPrice" | "firstYearPrice"
    >
): EnterprisePlan {
    const annualPrice = plan.price * 12;

    return {
        ...plan,
        annualPrice,
        firstYearPrice:
            annualPrice + plan.implementation,
    };
}

// ============================================================
// OFFICIAL PROPOSED EASY WMS PRICING
//
// price = monthly equivalent
// annualPrice = annual software license
// implementation = starting implementation estimate
//
// All values are USD.
// ============================================================

export const plans: EnterprisePlan[] = [
    createPlan({
        id: "professional",

        name: "Professional",

        price: 5000,

        implementation: 25000,

        description:
            "Visual warehouse management for independent warehouses and regional distribution centers.",

        audience:
            "Independent warehouses, manufacturers and regional distributors.",

        contract:
            "Annual enterprise agreement",

        facilities:
            "Single facility deployment",

        users:
            "Contract-based user allowance",

        support:
            "Proposed business-hours support",

        recommended: false,

        features:
            professionalFeatures,

        plannedFeatures:
            professionalPlannedFeatures,

        cta:
            "Request a demonstration",
    }),

    createPlan({
        id: "business",

        name: "Business",

        price: 15000,

        implementation: 75000,

        description:
            "Advanced warehouse intelligence for distribution centers and third-party logistics providers.",

        audience:
            "Distribution centers, retailers and 3PL providers.",

        contract:
            "Annual or multi-year enterprise agreement",

        facilities:
            "Contract-based facility allowance",

        users:
            "Contract-based user allowance",

        support:
            "Proposed priority enterprise support",

        recommended: true,

        features:
            businessFeatures,

        plannedFeatures:
            businessPlannedFeatures,

        cta:
            "Request a business proposal",
    }),

    createPlan({
        id: "enterprise",

        name: "Enterprise",

        price: 35000,

        implementation: 150000,

        description:
            "Enterprise warehouse management and operational intelligence for large distribution centers and complex multi-site operations.",

        audience:
            "Large retailers, manufacturers and logistics networks.",

        contract:
            "One-to-three-year enterprise agreement",

        facilities:
            "Contract-based multi-facility deployment",

        users:
            "Enterprise contract allowance",

        support:
            "Proposed dedicated technical support",

        recommended: false,

        features:
            enterpriseFeatures,

        plannedFeatures:
            enterprisePlannedFeatures,

        cta:
            "Schedule an enterprise consultation",
    }),

    createPlan({
        id: "global-enterprise",

        name: "Global Enterprise",

        price: 75000,

        implementation: 350000,

        description:
            "Custom enterprise warehouse intelligence for global distribution and fulfillment networks.",

        audience:
            "Global retailers, manufacturers and multinational logistics providers.",

        contract:
            "Multi-year enterprise agreement",

        facilities:
            "Custom global deployment",

        users:
            "Custom enterprise allowance",

        support:
            "Proposed contractual 24/7 support options",

        recommended: false,

        features:
            globalEnterpriseFeatures,

        plannedFeatures:
            globalEnterprisePlannedFeatures,

        cta:
            "Contact global enterprise sales",
    }),
];

// ============================================================
// FREE EASY WMS ACADEMY
// ============================================================

export const academyPlan = {
    id: "academy",

    name: "EASY WMS Academy",

    price: 0,

    annualPrice: 0,

    implementation: 0,

    firstYearPrice: 0,

    description:
        "Learn warehouse management regardless of your experience level.",

    audience:
        "Warehouse employees, students, supervisors, analysts and operations professionals.",

    features: [
        "Warehouse management fundamentals",
        "Warehouse terminology guide",
        "Inventory management education",
        "Receiving and putaway education",
        "Picking and packing education",
        "Shipping and returns education",
        "Enterprise warehouse management concepts",
        "Warehouse integration education",
        "Warehouse knowledge quizzes",
        "Visual warehouse management tutorials",
    ],

    href: "/help",

    cta: "Start learning for free",
};

// ============================================================
// PROFESSIONAL SERVICES
// ============================================================

export interface ProfessionalService {
    id: string;
    name: string;
    minimum: number;
    maximum: number;
    recurring: boolean;
    description: string;
}

export const professionalServices: ProfessionalService[] = [
    {
        id: "layout",

        name: "Warehouse digital layout creation",

        minimum: 2500,

        maximum: 25000,

        recurring: false,

        description:
            "Create a visual warehouse map based on approved physical facility information.",
    },

    {
        id: "blue-yonder",

        name: "Blue Yonder / JDA integration",

        minimum: 15000,

        maximum: 75000,

        recurring: false,

        description:
            "Proposed integration development for authorized Blue Yonder warehouse data.",
    },

    {
        id: "manhattan",

        name: "Manhattan WMS integration",

        minimum: 15000,

        maximum: 75000,

        recurring: false,

        description:
            "Proposed integration development for supported Manhattan warehouse information.",
    },

    {
        id: "sap",

        name: "SAP EWM integration",

        minimum: 25000,

        maximum: 100000,

        recurring: false,

        description:
            "Proposed integration development for approved SAP warehouse information.",
    },

    {
        id: "oracle",

        name: "Oracle WMS integration",

        minimum: 15000,

        maximum: 75000,

        recurring: false,

        description:
            "Proposed integration development for authorized Oracle warehouse information.",
    },

    {
        id: "infor",

        name: "Infor WMS integration",

        minimum: 15000,

        maximum: 75000,

        recurring: false,

        description:
            "Proposed integration development for supported Infor warehouse information.",
    },

    {
        id: "custom-api",

        name: "Custom WMS API integration",

        minimum: 10000,

        maximum: 50000,

        recurring: false,

        description:
            "Develop a custom integration based on approved customer API requirements.",
    },

    {
        id: "spreadsheet",

        name: "CSV and Excel import configuration",

        minimum: 2500,

        maximum: 15000,

        recurring: false,

        description:
            "Configure supported warehouse spreadsheet mapping and import workflows.",
    },

    {
        id: "migration",

        name: "Warehouse data migration",

        minimum: 5000,

        maximum: 50000,

        recurring: false,

        description:
            "Import, normalize and validate existing warehouse data.",
    },

    {
        id: "video",

        name: "Location video infrastructure",

        minimum: 5000,

        maximum: 50000,

        recurring: false,

        description:
            "Proposed configuration of authorized warehouse video recording and storage infrastructure.",
    },

    {
        id: "reporting",

        name: "Custom operational reporting",

        minimum: 2500,

        maximum: 15000,

        recurring: false,

        description:
            "Develop customer-specific warehouse reports and operational dashboards.",
    },

    {
        id: "training",

        name: "On-site warehouse training per day",

        minimum: 2500,

        maximum: 5000,

        recurring: false,

        description:
            "Provide contracted warehouse employee and management training.",
    },

    {
        id: "support",

        name: "Dedicated enterprise support per month",

        minimum: 2500,

        maximum: 10000,

        recurring: true,

        description:
            "Proposed contracted technical support beyond standard service allowances.",
    },
];

// ============================================================
// COMPETITOR PRICING BENCHMARKS
//
// No fabricated competitor prices.
// Customers enter their actual vendor quotations.
// ============================================================

export const pricingBenchmarks = [
    {
        name: "Blue Yonder / JDA",
        model: "Custom enterprise quotation",
        publicPrice: null,
        notes:
            "Pricing depends on licensed modules, facility requirements and deployment scope.",
    },

    {
        name: "Manhattan Active WM",
        model: "Custom enterprise quotation",
        publicPrice: null,
        notes:
            "Pricing depends on fulfillment requirements, licensed capabilities and contract terms.",
    },

    {
        name: "SAP EWM",
        model: "Custom enterprise licensing",
        publicPrice: null,
        notes:
            "Pricing depends on SAP architecture, deployment requirements and licensing.",
    },

    {
        name: "Oracle WMS",
        model: "Enterprise cloud licensing",
        publicPrice: null,
        notes:
            "Use a current Oracle quotation for an equivalent warehouse deployment.",
    },

    {
        name: "Infor WMS",
        model: "Custom enterprise quotation",
        publicPrice: null,
        notes:
            "Pricing depends on implementation requirements and licensed capabilities.",
    },

    {
        name: "Mecalux Easy WMS",
        model: "Custom quotation",
        publicPrice: null,
        notes:
            "Pricing depends on warehouse requirements and automation scope.",
    },
];

// ============================================================
// PRICING LOOKUP
// ============================================================

export function getPlanById(
    planId: string
): EnterprisePlan | undefined {
    return plans.find(
        (plan) => plan.id === planId
    );
}

export function getPlanByName(
    name: string
): EnterprisePlan | undefined {
    return plans.find(
        (plan) =>
            plan.name.toLowerCase() ===
            name.toLowerCase()
    );
}

// ============================================================
// FINANCIAL UTILITIES
// ============================================================

export const formatMoney = (
    value: number
): string => {
    if (!Number.isFinite(value)) {
        return "N/A";
    }

    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
    }).format(value);
};

export const formatNumber = (
    value: number
): string => {
    if (!Number.isFinite(value)) {
        return "N/A";
    }

    return new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 2,
    }).format(value);
};

export const formatPercent = (
    value: number | null
): string => {
    if (
        value === null ||
        !Number.isFinite(value)
    ) {
        return "N/A";
    }

    return `${value.toFixed(1)}%`;
};

const safeNumber = (
    value: number
): number =>
    Number.isFinite(value)
        ? Math.max(0, value)
        : 0;

const safePercent = (
    value: number
): number =>
    Math.min(
        100,
        safeNumber(value)
    );

const safeYears = (
    years: number
): number =>
    Math.min(
        10,
        Math.max(
            1,
            Math.floor(safeNumber(years))
        )
    );

// ============================================================
// TOTAL COST OF OWNERSHIP CALCULATOR
// ============================================================

export interface CostInputs {
    monthlyLicense: number;
    implementation: number;
    integration: number;
    migration: number;
    training: number;
    videoSetup: number;
    monthlyVideoStorage: number;
    monthlySupport: number;
    monthlyOtherCosts: number;
    annualIncreasePercent: number;
}

export interface YearlyOwnershipCost {
    year: number;
    recurring: number;
    upfront: number;
    total: number;
}

export function createDefaultCostInputs(
    planId = "enterprise"
): CostInputs {
    const plan =
        getPlanById(planId) ??
        plans[2];

    return {
        monthlyLicense: plan.price,

        implementation:
            plan.implementation,

        integration: 0,

        migration: 0,

        training: 0,

        videoSetup: 0,

        monthlyVideoStorage: 0,

        monthlySupport: 0,

        monthlyOtherCosts: 0,

        annualIncreasePercent: 0,
    };
}

export function calculateOwnershipCost(
    inputs: CostInputs,
    years: number
) {
    const contractYears =
        safeYears(years);

    const upfrontCost =
        safeNumber(inputs.implementation) +
        safeNumber(inputs.integration) +
        safeNumber(inputs.migration) +
        safeNumber(inputs.training) +
        safeNumber(inputs.videoSetup);

    const monthlyRecurring =
        safeNumber(inputs.monthlyLicense) +
        safeNumber(inputs.monthlyVideoStorage) +
        safeNumber(inputs.monthlySupport) +
        safeNumber(inputs.monthlyOtherCosts);

    const annualIncrease =
        safePercent(
            inputs.annualIncreasePercent
        ) / 100;

    const yearlyCosts: YearlyOwnershipCost[] =
        Array.from(
            { length: contractYears },
            (_, index) => {
                const recurring =
                    monthlyRecurring *
                    12 *
                    Math.pow(
                        1 + annualIncrease,
                        index
                    );

                const upfront =
                    index === 0
                        ? upfrontCost
                        : 0;

                return {
                    year: index + 1,

                    recurring,

                    upfront,

                    total:
                        recurring + upfront,
                };
            }
        );

    const totalCost =
        yearlyCosts.reduce(
            (total, year) =>
                total + year.total,
            0
        );

    return {
        contractYears,

        upfrontCost,

        monthlyRecurring,

        annualRecurring:
            monthlyRecurring * 12,

        firstYearCost:
            yearlyCosts[0].total,

        totalCost,

        yearlyCosts,

        averageAnnualCost:
            totalCost / contractYears,

        averageMonthlyCost:
            totalCost /
            (contractYears * 12),
    };
}

// ============================================================
// STANDARD PLAN OWNERSHIP COSTS
// ============================================================

export const planOwnershipCosts =
    plans.map((plan) => {
        const inputs =
            createDefaultCostInputs(
                plan.id
            );

        return {
            id: plan.id,

            name: plan.name,

            monthlyLicense:
                plan.price,

            annualLicense:
                plan.annualPrice,

            implementation:
                plan.implementation,

            firstYear:
                calculateOwnershipCost(
                    inputs,
                    1
                ).totalCost,

            threeYear:
                calculateOwnershipCost(
                    inputs,
                    3
                ).totalCost,

            fiveYear:
                calculateOwnershipCost(
                    inputs,
                    5
                ).totalCost,
        };
    });

// ============================================================
// COMPETITOR QUOTATION CALCULATOR
// ============================================================

export interface CompetitorQuoteInputs {
    competitorAnnualLicense: number;
    competitorImplementation: number;
    competitorAnnualOtherCosts: number;
    targetDiscount: number;
    easyImplementation: number;
    easyAnnualOtherCosts: number;
    years: number;
}

export const defaultCompetitorQuoteInputs:
    CompetitorQuoteInputs = {
        competitorAnnualLicense: 600000,

        competitorImplementation: 200000,

        competitorAnnualOtherCosts: 0,

        targetDiscount: 30,

        easyImplementation: 150000,

        easyAnnualOtherCosts: 0,

        years: 3,
    };

export function calculateCompetitiveQuote(
    inputs: CompetitorQuoteInputs
) {
    const years =
        safeYears(inputs.years);

    const competitorLicense =
        safeNumber(
            inputs.competitorAnnualLicense
        );

    const discount =
        safePercent(
            inputs.targetDiscount
        );

    const easyAnnualLicense =
        competitorLicense *
        (1 - discount / 100);

    const competitorAnnualTotal =
        competitorLicense +
        safeNumber(
            inputs.competitorAnnualOtherCosts
        );

    const easyAnnualTotal =
        easyAnnualLicense +
        safeNumber(
            inputs.easyAnnualOtherCosts
        );

    const competitorFirstYear =
        competitorAnnualTotal +
        safeNumber(
            inputs.competitorImplementation
        );

    const easyFirstYear =
        easyAnnualTotal +
        safeNumber(
            inputs.easyImplementation
        );

    const competitorTotal =
        safeNumber(
            inputs.competitorImplementation
        ) +
        years * competitorAnnualTotal;

    const easyTotal =
        safeNumber(
            inputs.easyImplementation
        ) +
        years * easyAnnualTotal;

    const totalSavings =
        competitorTotal - easyTotal;

    return {
        years,

        discount,

        competitorAnnualLicense:
            competitorLicense,

        easyAnnualLicense,

        easyMonthlyLicense:
            easyAnnualLicense / 12,

        annualLicenseSavings:
            competitorLicense -
            easyAnnualLicense,

        competitorFirstYear,

        easyFirstYear,

        firstYearSavings:
            competitorFirstYear -
            easyFirstYear,

        competitorTotal,

        easyTotal,

        totalSavings,

        savingsPercent:
            competitorTotal > 0
                ? (
                    totalSavings /
                    competitorTotal
                ) * 100
                : null,

        meetsProfessionalStartingPrice:
            easyAnnualLicense >=
            plans[0].annualPrice,

        disclaimer:
            "Illustrative quotation scenario only. Equivalent product scope and commercial approval are required.",
    };
}

// ============================================================
// COMPARE AN EXISTING EASY WMS PLAN
// AGAINST A COMPETITOR QUOTATION
// ============================================================

export interface PlanComparisonInputs {
    planId: string;
    competitorAnnualLicense: number;
    competitorImplementation: number;
    competitorAnnualOtherCosts: number;
    easyAnnualOtherCosts: number;
    easyAdditionalImplementation: number;
    years: number;
}

export function compareEnterprisePlan(
    inputs: PlanComparisonInputs
) {
    const plan =
        getPlanById(inputs.planId) ??
        plans[2];

    const years =
        safeYears(inputs.years);

    const competitorAnnualLicense =
        safeNumber(
            inputs.competitorAnnualLicense
        );

    const competitorAnnualCost =
        competitorAnnualLicense +
        safeNumber(
            inputs.competitorAnnualOtherCosts
        );

    const easyAnnualCost =
        plan.annualPrice +
        safeNumber(
            inputs.easyAnnualOtherCosts
        );

    const easyImplementation =
        plan.implementation +
        safeNumber(
            inputs.easyAdditionalImplementation
        );

    const competitorTotal =
        safeNumber(
            inputs.competitorImplementation
        ) +
        competitorAnnualCost * years;

    const easyTotal =
        easyImplementation +
        easyAnnualCost * years;

    const annualLicenseSavings =
        competitorAnnualLicense -
        plan.annualPrice;

    const totalSavings =
        competitorTotal - easyTotal;

    return {
        plan,

        years,

        competitorAnnualLicense,

        easyAnnualLicense:
            plan.annualPrice,

        annualLicenseSavings,

        licenseSavingsPercent:
            competitorAnnualLicense > 0
                ? (
                    annualLicenseSavings /
                    competitorAnnualLicense
                ) * 100
                : null,

        competitorTotal,

        easyTotal,

        totalSavings,

        savingsPercent:
            competitorTotal > 0
                ? (
                    totalSavings /
                    competitorTotal
                ) * 100
                : null,
    };
}

// ============================================================
// ENTERPRISE ROI CALCULATOR
// ============================================================

export interface ROIInputs {
    employees: number;
    hourlyLaborCost: number;
    minutesSavedDaily: number;
    workingDaysMonthly: number;
    realizationPercent: number;
    annualOtherSavings: number;
    firstYearCost: number;
    annualRecurringCost: number;
}

export const defaultROIInputs: ROIInputs = {
    employees: 500,

    hourlyLaborCost: 25,

    minutesSavedDaily: 15,

    workingDaysMonthly: 22,

    realizationPercent: 70,

    annualOtherSavings: 0,

    firstYearCost: 570000,

    annualRecurringCost: 420000,
};

export function calculateEnterpriseROI(
    inputs: ROIInputs
) {
    const employees =
        Math.floor(
            safeNumber(inputs.employees)
        );

    const laborCost =
        safeNumber(
            inputs.hourlyLaborCost
        );

    const minutes =
        Math.min(
            1440,
            safeNumber(
                inputs.minutesSavedDaily
            )
        );

    const days =
        Math.min(
            31,
            safeNumber(
                inputs.workingDaysMonthly
            )
        );

    const realization =
        safePercent(
            inputs.realizationPercent
        ) / 100;

    const monthlyHours =
        employees *
        (minutes / 60) *
        days;

    const annualHours =
        monthlyHours * 12;

    const grossAnnualLaborValue =
        annualHours * laborCost;

    const realizedAnnualLaborValue =
        grossAnnualLaborValue *
        realization;

    const annualOtherSavings =
        safeNumber(
            inputs.annualOtherSavings
        );

    const annualBenefit =
        realizedAnnualLaborValue +
        annualOtherSavings;

    const firstYearCost =
        safeNumber(
            inputs.firstYearCost
        );

    const recurringCost =
        safeNumber(
            inputs.annualRecurringCost
        );

    const firstYearNetValue =
        annualBenefit -
        firstYearCost;

    const annualNetValue =
        annualBenefit -
        recurringCost;

    const roi =
        firstYearCost > 0
            ? (
                firstYearNetValue /
                firstYearCost
            ) * 100
            : null;

    const valuePerDailyMinute =
        employees *
        laborCost *
        days *
        12 *
        realization /
        60;

    const firstYearRequiredLaborValue =
        Math.max(
            0,
            firstYearCost -
            annualOtherSavings
        );

    const recurringRequiredLaborValue =
        Math.max(
            0,
            recurringCost -
            annualOtherSavings
        );

    const breakEvenMinutes =
        firstYearRequiredLaborValue === 0
            ? 0
            : valuePerDailyMinute > 0
                ? firstYearRequiredLaborValue /
                    valuePerDailyMinute
                : null;

    const recurringBreakEvenMinutes =
        recurringRequiredLaborValue === 0
            ? 0
            : valuePerDailyMinute > 0
                ? recurringRequiredLaborValue /
                    valuePerDailyMinute
                : null;

    const upfrontCost =
        Math.max(
            0,
            firstYearCost -
            recurringCost
        );

    const monthlyNetBenefit =
        annualNetValue / 12;

    const paybackMonths =
        monthlyNetBenefit > 0
            ? upfrontCost /
                monthlyNetBenefit
            : null;

    return {
        employees,

        monthlyHours,

        annualHours,

        grossAnnualLaborValue,

        realizedAnnualLaborValue,

        annualOtherSavings,

        annualBenefit,

        firstYearCost,

        recurringCost,

        firstYearNetValue,

        annualNetValue,

        roi,

        breakEvenMinutes,

        recurringBreakEvenMinutes,

        upfrontCost,

        monthlyNetBenefit,

        paybackMonths,

        firstYearBreakEven:
            firstYearNetValue >= 0,

        annualBreakEven:
            annualNetValue >= 0,
    };
}

// ============================================================
// MULTI-YEAR ROI CALCULATOR
// ============================================================

export interface MultiYearROIInputs {
    costs: CostInputs;
    annualBenefit: number;
    years: number;
    annualBenefitGrowthPercent: number;
}

export function calculateMultiYearROI(
    inputs: MultiYearROIInputs
) {
    const years =
        safeYears(inputs.years);

    const ownership =
        calculateOwnershipCost(
            inputs.costs,
            years
        );

    const initialAnnualBenefit =
        safeNumber(
            inputs.annualBenefit
        );

    const growth =
        safePercent(
            inputs.annualBenefitGrowthPercent
        ) / 100;

    let cumulativeNetValue = 0;

    const yearlyResults =
        ownership.yearlyCosts.map(
            (year, index) => {
                const benefit =
                    initialAnnualBenefit *
                    Math.pow(
                        1 + growth,
                        index
                    );

                const netValue =
                    benefit - year.total;

                cumulativeNetValue +=
                    netValue;

                return {
                    year: year.year,

                    benefit,

                    cost: year.total,

                    netValue,

                    cumulativeNetValue,
                };
            }
        );

    const totalBenefit =
        yearlyResults.reduce(
            (sum, year) =>
                sum + year.benefit,
            0
        );

    const totalCost =
        ownership.totalCost;

    const netValue =
        totalBenefit - totalCost;

    const roi =
        totalCost > 0
            ? (
                netValue /
                totalCost
            ) * 100
            : null;

    const breakEvenYear =
        yearlyResults.find(
            (year) =>
                year.cumulativeNetValue >= 0
        )?.year ?? null;

    return {
        years,

        totalBenefit,

        totalCost,

        netValue,

        roi,

        breakEvenYear,

        yearlyResults,
    };
}

// ============================================================
// EMPLOYEE TRAINING SAVINGS CALCULATOR
// ============================================================

export interface TrainingSavingsInputs {
    annualNewEmployees: number;
    currentTrainingHours: number;
    projectedTrainingHours: number;
    hourlyEmployeeCost: number;
    hourlyTrainerCost: number;
    trainerHoursSavedPerEmployee: number;
}

export function calculateTrainingSavings(
    inputs: TrainingSavingsInputs
) {
    const employees =
        Math.floor(
            safeNumber(
                inputs.annualNewEmployees
            )
        );

    const currentHours =
        safeNumber(
            inputs.currentTrainingHours
        );

    const projectedHours =
        safeNumber(
            inputs.projectedTrainingHours
        );

    const employeeHoursSaved =
        employees *
        Math.max(
            0,
            currentHours -
            projectedHours
        );

    const employeeSavings =
        employeeHoursSaved *
        safeNumber(
            inputs.hourlyEmployeeCost
        );

    const trainerHoursSaved =
        employees *
        safeNumber(
            inputs.trainerHoursSavedPerEmployee
        );

    const trainerSavings =
        trainerHoursSaved *
        safeNumber(
            inputs.hourlyTrainerCost
        );

    return {
        employees,

        employeeHoursSaved,

        trainerHoursSaved,

        employeeSavings,

        trainerSavings,

        totalAnnualSavings:
            employeeSavings +
            trainerSavings,
    };
}

// ============================================================
// LOCATION VIDEO INTELLIGENCE ROI CALCULATOR
// ============================================================

export interface VideoROIInputs {
    monthlyInvestigations: number;
    currentMinutesPerInvestigation: number;
    projectedMinutesPerInvestigation: number;
    employeesPerInvestigation: number;
    hourlyLaborCost: number;
    annualOtherSavings: number;
    videoSetupCost: number;
    monthlyVideoCost: number;
}

export function calculateVideoROI(
    inputs: VideoROIInputs
) {
    const investigations =
        safeNumber(
            inputs.monthlyInvestigations
        );

    const minutesSaved =
        Math.max(
            0,

            safeNumber(
                inputs.currentMinutesPerInvestigation
            ) -

            safeNumber(
                inputs.projectedMinutesPerInvestigation
            )
        );

    const monthlyHoursSaved =
        investigations *
        (minutesSaved / 60) *
        safeNumber(
            inputs.employeesPerInvestigation
        );

    const annualHoursSaved =
        monthlyHoursSaved * 12;

    const annualLaborValue =
        annualHoursSaved *
        safeNumber(
            inputs.hourlyLaborCost
        );

    const annualBenefit =
        annualLaborValue +
        safeNumber(
            inputs.annualOtherSavings
        );

    const annualRecurringCost =
        safeNumber(
            inputs.monthlyVideoCost
        ) * 12;

    const firstYearCost =
        safeNumber(
            inputs.videoSetupCost
        ) +
        annualRecurringCost;

    const firstYearNetValue =
        annualBenefit -
        firstYearCost;

    const annualNetValue =
        annualBenefit -
        annualRecurringCost;

    const roi =
        firstYearCost > 0
            ? (
                firstYearNetValue /
                firstYearCost
            ) * 100
            : null;

    return {
        investigations,

        minutesSaved,

        monthlyHoursSaved,

        annualHoursSaved,

        annualLaborValue,

        annualBenefit,

        annualRecurringCost,

        firstYearCost,

        firstYearNetValue,

        annualNetValue,

        roi,
    };
}

// ============================================================
// WAREHOUSE INTEGRATION PROVIDERS
// ============================================================

export const integrationProviders = [
    {
        id: "blue-yonder",

        name: "Blue Yonder / JDA",

        status: "Planned",

        description:
            "Proposed integration with authorized warehouse inventory, location and movement information.",

        dataTypes: [
            "Warehouse locations",
            "Inventory records",
            "Storage assignments",
            "Transport tasks",
            "Product information",
        ],

        implementationFrom: 15000,
    },

    {
        id: "manhattan",

        name: "Manhattan Active WM",

        status: "Planned",

        description:
            "Proposed integration with supported Manhattan warehouse and fulfillment information.",

        dataTypes: [
            "Inventory records",
            "Storage locations",
            "Warehouse movements",
            "Fulfillment information",
        ],

        implementationFrom: 15000,
    },

    {
        id: "sap",

        name: "SAP EWM",

        status: "Planned",

        description:
            "Proposed integration with authorized SAP warehouse execution information.",

        dataTypes: [
            "Storage bins",
            "Warehouse tasks",
            "Inventory records",
            "Handling units",
        ],

        implementationFrom: 25000,
    },

    {
        id: "oracle",

        name: "Oracle WMS",

        status: "Planned",

        description:
            "Proposed integration with supported Oracle cloud warehouse information.",

        dataTypes: [
            "Inventory records",
            "Warehouse locations",
            "Operational tasks",
            "Product information",
        ],

        implementationFrom: 15000,
    },

    {
        id: "infor",

        name: "Infor WMS",

        status: "Planned",

        description:
            "Proposed integration with supported Infor warehouse operations.",

        dataTypes: [
            "Warehouse inventory",
            "Storage locations",
            "Operational tasks",
            "Product records",
        ],

        implementationFrom: 15000,
    },

    {
        id: "custom-api",

        name: "Custom WMS API",

        status: "Planned",

        description:
            "Proposed custom integration using approved warehouse APIs and data exchange requirements.",

        dataTypes: [
            "Custom inventory records",
            "Custom warehouse locations",
            "Operational events",
            "Warehouse movement information",
        ],

        implementationFrom: 10000,
    },

    {
        id: "spreadsheet",

        name: "CSV and Excel",

        status: "Planned",

        description:
            "Proposed warehouse spreadsheet import and field mapping capabilities.",

        dataTypes: [
            "Location spreadsheets",
            "Inventory spreadsheets",
            "Product records",
            "Rack information",
        ],

        implementationFrom: 2500,
    },
];

// ============================================================
// LOCATION VIDEO INTELLIGENCE USE CASES
// ============================================================

export const videoUseCases = [
    {
        title: "Missing inventory investigations",

        problem:
            "Warehouse records indicate inventory is stored in a location, but employees cannot find it.",

        solution:
            "Planned location-specific video history could provide additional authorized visual evidence.",

        benefit:
            "Potentially reduce investigation time.",
    },

    {
        title: "Damaged inventory investigations",

        problem:
            "Employees need to understand when inventory damage was first observed.",

        solution:
            "Planned video evidence could help authorized users review previously recorded storage conditions.",

        benefit:
            "Support operational investigations.",
    },

    {
        title: "Shift handovers",

        problem:
            "Important warehouse location information may not be communicated between shifts.",

        solution:
            "Planned location video recordings could provide additional visual context.",

        benefit:
            "Improve operational communication.",
    },

    {
        title: "Remote warehouse troubleshooting",

        problem:
            "Warehouse analysts may need physical location information while working remotely.",

        solution:
            "Planned authorized location video access could provide visual context before an on-site investigation.",

        benefit:
            "Potentially reduce unnecessary physical inspections.",
    },

    {
        title: "Inventory reconciliation",

        problem:
            "Recorded inventory information differs from physical observations.",

        solution:
            "Planned video evidence could supplement warehouse records during investigations.",

        benefit:
            "Support inventory reconciliation workflows.",
    },

    {
        title: "Storage condition verification",

        problem:
            "Employees need to understand the condition of a specific warehouse storage location.",

        solution:
            "Planned location-specific recordings could provide authorized visual information.",

        benefit:
            "Support storage condition reviews.",
    },
];

// ============================================================
// WHY EASY WMS
// ============================================================

export const valuePropositions = [
    {
        title:
            "Visual-first warehouse management",

        description:
            "Understand warehouse information through interactive maps rather than relying exclusively on location codes and tables.",

        status:
            "Prototype",
    },

    {
        title:
            "Warehouse education for everyone",

        description:
            "Learn warehouse management terminology and operational concepts through EASY WMS Academy.",

        status:
            "Prototype",
    },

    {
        title:
            "Location Video Intelligence",

        description:
            "Associate authorized video recordings with individual mapped warehouse storage locations.",

        status:
            "Planned",
    },

    {
        title:
            "Competitive enterprise ownership costs",

        description:
            "Evaluate proposed licensing and implementation costs against equivalent enterprise software quotations.",

        status:
            "Proposed commercial strategy",
    },

    {
        title:
            "Accessible warehouse search",

        description:
            "Find recorded inventory, racks, products and storage locations through a visual search experience.",

        status:
            "Prototype",
    },

    {
        title:
            "Enterprise integration architecture",

        description:
            "Develop supported connections to existing warehouse systems without requiring unnecessary replacement of customer technology.",

        status:
            "Planned",
    },

    {
        title:
            "Centralized warehouse workspaces",

        description:
            "Access authorized warehouse facilities through a centralized workspace experience.",

        status:
            "Prototype",
    },

    {
        title:
            "Plain-English operational intelligence",

        description:
            "Make warehouse information easier to understand for new employees and experienced professionals.",

        status:
            "Prototype",
    },
];

// ============================================================
// FREQUENTLY ASKED QUESTIONS
// ============================================================

export const pricingFAQs = [
    {
        question:
            "How much does EASY WMS cost?",

        answer:
            "Proposed annual enterprise licensing starts at $60,000 for Professional, $180,000 for Business, $420,000 for Enterprise and $900,000 for Global Enterprise. Final pricing depends on validated deployment requirements.",
    },

    {
        question:
            "How much does EASY WMS implementation cost?",

        answer:
            "Proposed implementation starts at $25,000 for Professional, $75,000 for Business, $150,000 for Enterprise and $350,000 for Global Enterprise. Additional services may be quoted separately.",
    },

    {
        question:
            "Is EASY WMS cheaper than Blue Yonder?",

        answer:
            "EASY WMS targets competitive pricing against equivalent enterprise quotations. Actual savings depend on licensed capabilities, facilities, users, implementation and support requirements.",
    },

    {
        question:
            "Is EASY WMS cheaper than Manhattan WMS?",

        answer:
            "EASY WMS aims to offer competitive ownership costs for equivalent validated deployments. A current Manhattan quotation is required to calculate a meaningful comparison.",
    },

    {
        question:
            "Is EASY WMS cheaper than SAP EWM?",

        answer:
            "Pricing comparisons depend on SAP architecture, licensed functionality, integration requirements and customer contract terms. EASY WMS provides financial calculators for evaluating equivalent proposals.",
    },

    {
        question:
            "Is EASY WMS cheaper than Oracle WMS?",

        answer:
            "Actual pricing depends on user allowances, facility requirements, licensed modules and implementation. Compare a current Oracle quotation against a proposed EASY WMS deployment.",
    },

    {
        question:
            "Does EASY WMS offer monthly subscriptions?",

        answer:
            "Enterprise licensing is proposed on an annual or multi-year contract basis. Monthly prices represent equivalent monthly licensing costs rather than guaranteed month-to-month subscriptions.",
    },

    {
        question:
            "What is included in implementation?",

        answer:
            "Implementation scope is determined through technical discovery and may include configuration, warehouse layout preparation, deployment planning and validation. Integrations, migration and training may require separate quotations.",
    },

    {
        question:
            "Does EASY WMS integrate with existing warehouse software?",

        answer:
            "Integrations are planned for Blue Yonder, JDA, Manhattan, SAP EWM, Oracle, Infor, custom APIs and spreadsheets. Each integration requires authorization, development, configuration and validation.",
    },

    {
        question:
            "What is Location Video Intelligence?",

        answer:
            "Location Video Intelligence is a planned EASY WMS capability designed to associate authorized video recordings with individual mapped warehouse storage locations.",
    },

    {
        question:
            "Does EASY WMS offer free warehouse training?",

        answer:
            "EASY WMS Academy provides educational warehouse management content covering terminology, inventory management, receiving, putaway, picking, packing and shipping.",
    },

    {
        question:
            "Do I need warehouse management experience to use EASY WMS?",

        answer:
            "EASY WMS is designed around visual warehouse information and plain-English explanations. Production warehouse roles may still require appropriate operational training.",
    },

    {
        question:
            "Can I calculate my warehouse software ROI?",

        answer:
            "Yes. EASY WMS provides financial calculation tools for estimating labor productivity value, implementation expenses, recurring costs, potential ROI and break-even requirements.",
    },

    {
        question:
            "Are all advertised EASY WMS features available today?",

        answer:
            "No. EASY WMS is a development-stage platform. Features are identified as prototype or planned, and production capabilities require validation before commercial deployment.",
    },

    {
        question:
            "Is EASY WMS affiliated with Mecalux?",

        answer:
            "This EASY WMS project is independently developed and is not presented as affiliated with Mecalux or its Easy WMS product.",
    },
];

// ============================================================
// SEO NAVIGATION
// ============================================================

export const seoNavigation = [
    {
        label: "Features",
        href: "/features",
    },

    {
        label: "Compare",
        href: "/compare",
    },

    {
        label: "Enterprise Pricing",
        href: "/pricing",
    },

    {
        label: "ROI Calculator",
        href: "/roi-calculator",
    },

    {
        label: "Integrations",
        href: "/integrations",
    },

    {
        label: "Location Video Intelligence",
        href: "/features/location-video",
    },

    {
        label: "EASY WMS Academy",
        href: "/help",
    },
];

// ============================================================
// SEO PAGE RESOLUTION
// ============================================================

export function getSEOPage(
    slug: string
): SEOPageData | undefined {
    return (
        generalPages[slug] ??
        featurePages[slug] ??
        competitorPages[slug]
    );
}

// ============================================================
// SEO METADATA
// ============================================================

export function createPageMetadata(
    page: SEOPageData,
    pathname: string
) {
    const normalizedPath =
        pathname.startsWith("/")
            ? pathname
            : `/${pathname}`;

    const canonicalPath =
        normalizedPath === "/why-wcm"
            ? "/why-easy-wms"
            : normalizedPath;

    return {
        title:
            page.title.includes(BRAND.name)
                ? page.title
                : `${page.title} | ${BRAND.name}`,

        description:
            page.description,

        keywords:
            page.keyword,

        canonical:
            `${BRAND.domain}${canonicalPath}`,

        openGraph: {
            title:
                page.title,

            description:
                page.description,

            siteName:
                BRAND.name,

            url:
                `${BRAND.domain}${canonicalPath}`,

            type:
                "website",
        },
    };
}

// ============================================================
// SOFTWARE APPLICATION STRUCTURED DATA
// ============================================================

export function createSoftwareStructuredData() {
    return {
        "@context":
            "https://schema.org",

        "@type":
            "SoftwareApplication",

        name:
            BRAND.name,

        url:
            BRAND.domain,

        description:
            BRAND.description,

        applicationCategory:
            "BusinessApplication",

        operatingSystem:
            "Web Browser",

        softwareVersion:
            "Development Preview",
    };
}

// ============================================================
// FAQ STRUCTURED DATA
// ============================================================

export function createFAQStructuredData() {
    return {
        "@context":
            "https://schema.org",

        "@type":
            "FAQPage",

        mainEntity:
            pricingFAQs.map((faq) => ({
                "@type":
                    "Question",

                name:
                    faq.question,

                acceptedAnswer: {
                    "@type":
                        "Answer",

                    text:
                        faq.answer,
                },
            })),
    };
}

// ============================================================
// FINANCIAL CALCULATOR DISCLOSURES
// ============================================================

export const calculatorDisclosures = {
    roi:
        "Financial estimates are illustrative. Recovered employee time does not necessarily produce cash savings. Actual results require measured customer outcomes.",

    ownership:
        "Ownership estimates exclude taxes, financing costs and expenses not entered into the calculator. Additional expenses should not duplicate costs already included in implementation or licensing.",

    comparison:
        "Competitor quotation values must be supplied by the customer. Default values are hypothetical examples and do not represent actual vendor pricing.",

    video:
        "Location Video Intelligence is planned. Estimated video-related productivity improvements have not been validated through production customer deployments.",

    training:
        "Training savings are hypothetical and depend on measured employee and trainer productivity improvements.",

    commercial:
        "Calculator results do not constitute a binding quotation, purchase agreement or guaranteed enterprise pricing.",
};

// ============================================================
// END OF EASY WMS SEO & ENTERPRISE CONFIGURATION
// ============================================================