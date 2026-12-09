import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type FormEvent,
} from "react";

import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    Divider,
    IconButton,
    InputAdornment,
    MenuItem,
    Stack,
    TextField,
    Tooltip,
    Typography,
} from "@mui/material";

import VideocamRounded from "@mui/icons-material/VideocamRounded";
import UploadFileRounded from "@mui/icons-material/UploadFileRounded";
import LocationOnRounded from "@mui/icons-material/LocationOnRounded";
import PlayCircleRounded from "@mui/icons-material/PlayCircleRounded";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import CommentRounded from "@mui/icons-material/CommentRounded";
import LockRounded from "@mui/icons-material/LockRounded";
import SearchRounded from "@mui/icons-material/SearchRounded";
import PushPinRounded from "@mui/icons-material/PushPinRounded";
import ArchiveRounded from "@mui/icons-material/ArchiveRounded";
import CameraAltRounded from "@mui/icons-material/CameraAltRounded";

import { useAtomValue } from "jotai";

import {
    activeWarehouseIdAtom,
    canOperateWarehouseAtom,
    warehouseRoleAtom,
} from "../store/warehouseSession";

import {
    VIDEO_CATEGORIES,
    MAX_VIDEO_SIZE,
    formatVideoCategory,
    getLocationVideos,
    getVideoPlaybackUrl,
    uploadLocationVideo,
    getVideoComments,
    addVideoComment,
    archiveLocationVideo,
    setLocationVideoPinned,
    type LocationVideo,
    type VideoCategory,
    type VideoComment,
} from "../services/videoService";


/* =========================================================
   TYPES
   ========================================================= */

interface LocationVideoReelProps {
    locationCode: string;
}

interface ReelContentProps {
    warehouseId: string;
    locationCode: string;
    canUpload: boolean;
    canManage: boolean;
}


/* =========================================================
   HELPERS
   ========================================================= */

function getErrorMessage(
    error: unknown,
    fallback: string
): string {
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

    return fallback;
}

function formatDate(value: string): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
    });
}

function formatFileSize(
    bytes: number | null
): string {
    if (bytes === null) {
        return "Unknown size";
    }

    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatTimestamp(seconds: number): string {
    const safeSeconds = Math.max(
        0,
        Math.floor(seconds)
    );

    const minutes = Math.floor(safeSeconds / 60);

    const remainder = safeSeconds % 60;

    return `${minutes}:${String(remainder).padStart(2, "0")}`;
}


/* =========================================================
   LOCATION VIDEO CONTENT
   ========================================================= */

function ReelContent({
    warehouseId,
    locationCode,
    canUpload,
    canManage,
}: ReelContentProps) {

    const [videos, setVideos] =
        useState<LocationVideo[]>([]);

    const [selected, setSelected] =
        useState<LocationVideo | null>(null);

    const [playbackUrl, setPlaybackUrl] =
        useState("");

    const [comments, setComments] =
        useState<VideoComment[]>([]);

    const [comment, setComment] = useState("");

    const [search, setSearch] = useState("");

    const [categoryFilter, setCategoryFilter] =
        useState("all");

    const [loading, setLoading] =
        useState(true);

    const [playerLoading, setPlayerLoading] =
        useState(false);

    const [uploading, setUploading] =
        useState(false);

    const [commenting, setCommenting] =
        useState(false);

    const [managing, setManaging] =
        useState(false);

    const [showUpload, setShowUpload] =
        useState(false);

    const [refreshKey, setRefreshKey] =
        useState(0);

    const [title, setTitle] = useState("");

    const [description, setDescription] =
        useState("");

    const [category, setCategory] =
        useState<VideoCategory>("general");

    const [file, setFile] =
        useState<File | null>(null);

    const [error, setError] = useState("");

    const [success, setSuccess] = useState("");

    const videoRef =
        useRef<HTMLVideoElement>(null);

    const uploadLock = useRef(false);

    const commentLock = useRef(false);

    const managementLock = useRef(false);

    const playerRequest = useRef(0);

    const activeRef = useRef(true);


/* =========================================================
   COMPONENT LIFECYCLE
   ========================================================= */

    useEffect(() => {
        activeRef.current = true;

        return () => {
            activeRef.current = false;
            playerRequest.current++;
        };
    }, []);


/* =========================================================
   LOAD LOCATION RECORDINGS
   ========================================================= */

    useEffect(() => {

        let active = true;

        async function load() {
            try {

                const data = await getLocationVideos(
                    warehouseId,
                    locationCode
                );

                if (active) {
                    setVideos(data);
                }

            } catch (error) {

                if (active) {
                    setError(
                        getErrorMessage(
                            error,
                            "Unable to load videos."
                        )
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

    }, [
        warehouseId,
        locationCode,
        refreshKey,
    ]);


/* =========================================================
   SEARCH AND FILTERING
   ========================================================= */

    const filteredVideos = useMemo(() => {

        const query = search.trim().toLowerCase();

        return videos.filter((video) => {

            const matchesCategory =
                categoryFilter === "all" ||
                video.category === categoryFilter;

            const matchesSearch =
                !query ||
                [
                    video.title,
                    video.description,
                    formatVideoCategory(video.category),
                    video.location_code,
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase()
                    .includes(query);

            return matchesCategory && matchesSearch;

        });

    }, [
        videos,
        search,
        categoryFilter,
    ]);

    const pinnedCount = videos.filter(
        (video) => video.is_pinned
    ).length;


/* =========================================================
   REFRESH
   ========================================================= */

    function refresh() {
        setLoading(true);
        setError("");

        setRefreshKey(
            (previous) => previous + 1
        );
    }


/* =========================================================
   VIDEO PLAYBACK
   ========================================================= */

    async function selectVideo(
        video: LocationVideo
    ) {

        const request = ++playerRequest.current;

        setSelected(video);
        setPlaybackUrl("");
        setComments([]);
        setComment("");
        setPlayerLoading(true);
        setError("");

        try {

            const url = await getVideoPlaybackUrl(
                video.storage_path
            );

            if (
                !activeRef.current ||
                request !== playerRequest.current
            ) {
                return;
            }

            setPlaybackUrl(url);

            const videoComments =
                await getVideoComments(
                    warehouseId,
                    video.id
                );

            if (
                activeRef.current &&
                request === playerRequest.current
            ) {
                setComments(videoComments);
            }

        } catch (error) {

            if (
                activeRef.current &&
                request === playerRequest.current
            ) {
                setError(
                    getErrorMessage(
                        error,
                        "Unable to open recording."
                    )
                );
            }

        } finally {

            if (
                activeRef.current &&
                request === playerRequest.current
            ) {
                setPlayerLoading(false);
            }

        }
    }


/* =========================================================
   VIDEO UPLOAD
   ========================================================= */

    async function handleUpload(
        event: FormEvent
    ) {

        event.preventDefault();

        if (
            uploadLock.current ||
            !canUpload
        ) {
            return;
        }

        if (!file) {
            setError("Select a video file.");
            return;
        }

        if (!title.trim()) {
            setError("Enter a recording title.");
            return;
        }

        if (file.size > MAX_VIDEO_SIZE) {
            setError(
                "Maximum video size is 50 MB."
            );
            return;
        }

        uploadLock.current = true;

        setUploading(true);
        setError("");
        setSuccess("");

        try {

            const video = await uploadLocationVideo({
                warehouseId,
                locationCode,
                file,
                title,
                description,
                category,
            });

            if (!activeRef.current) {
                return;
            }

            setSuccess(
                "Recording successfully linked to this location."
            );

            setTitle("");
            setDescription("");
            setCategory("general");
            setFile(null);
            setShowUpload(false);

            refresh();

            await selectVideo(video);

        } catch (error) {

            if (activeRef.current) {
                setError(
                    getErrorMessage(
                        error,
                        "Video upload failed."
                    )
                );
            }

        } finally {

            uploadLock.current = false;

            if (activeRef.current) {
                setUploading(false);
            }

        }
    }


/* =========================================================
   INVESTIGATION COMMENTS
   ========================================================= */

    async function handleComment(
        event: FormEvent
    ) {

        event.preventDefault();

        if (
            commentLock.current ||
            !selected ||
            !comment.trim() ||
            !canUpload
        ) {
            return;
        }

        const request = playerRequest.current;

        commentLock.current = true;

        setCommenting(true);
        setError("");

        try {

            const result = await addVideoComment(
                warehouseId,
                selected.id,
                comment,
                videoRef.current?.currentTime
            );

            if (
                activeRef.current &&
                request === playerRequest.current
            ) {

                setComments(
                    (previous) => [
                        ...previous,
                        result,
                    ]
                );

                setComment("");

            }

        } catch (error) {

            if (activeRef.current) {
                setError(
                    getErrorMessage(
                        error,
                        "Unable to save investigation note."
                    )
                );
            }

        } finally {

            commentLock.current = false;

            if (activeRef.current) {
                setCommenting(false);
            }

        }
    }


/* =========================================================
   PIN VIDEO
   ========================================================= */

    async function handlePin(
        video: LocationVideo
    ) {

        if (
            !canManage ||
            managementLock.current
        ) {
            return;
        }

        managementLock.current = true;

        setManaging(true);
        setError("");

        try {

            const updated =
                await setLocationVideoPinned(
                    warehouseId,
                    video.id,
                    !video.is_pinned
                );

            if (!activeRef.current) return;

            setVideos((previous) =>
                previous.map((item) =>
                    item.id === updated.id
                        ? updated
                        : item
                )
            );

            setSelected((previous) =>
                previous?.id === updated.id
                    ? updated
                    : previous
            );

            setSuccess(
                updated.is_pinned
                    ? "Recording pinned."
                    : "Recording unpinned."
            );

            refresh();

        } catch (error) {

            if (activeRef.current) {
                setError(
                    getErrorMessage(
                        error,
                        "Unable to update recording."
                    )
                );
            }

        } finally {

            managementLock.current = false;

            if (activeRef.current) {
                setManaging(false);
            }

        }
    }


/* =========================================================
   ARCHIVE VIDEO
   ========================================================= */

    async function handleArchive(
        video: LocationVideo
    ) {

        if (
            !canManage ||
            managementLock.current
        ) {
            return;
        }

        const confirmed = window.confirm(
            `Archive "${video.title}"? ` +
            "The recording will be removed from the active reel."
        );

        if (!confirmed) return;

        managementLock.current = true;

        setManaging(true);
        setError("");

        try {

            await archiveLocationVideo(
                warehouseId,
                video.id
            );

            if (!activeRef.current) return;

            setVideos((previous) =>
                previous.filter(
                    (item) => item.id !== video.id
                )
            );

            if (selected?.id === video.id) {

                playerRequest.current++;

                setSelected(null);
                setPlaybackUrl("");
                setComments([]);
                setPlayerLoading(false);

            }

            setSuccess(
                "Recording successfully archived."
            );

            refresh();

        } catch (error) {

            if (activeRef.current) {
                setError(
                    getErrorMessage(
                        error,
                        "Unable to archive recording."
                    )
                );
            }

        } finally {

            managementLock.current = false;

            if (activeRef.current) {
                setManaging(false);
            }

        }
    }


/* =========================================================
   FILE SELECTION
   ========================================================= */

    function selectFile(
        selectedFile: File | null
    ) {

        if (!selectedFile) return;

        if (
            selectedFile.size > MAX_VIDEO_SIZE
        ) {
            setError(
                "Maximum video size is 50 MB."
            );

            return;
        }

        setFile(selectedFile);
        setError("");

        if (!title.trim()) {

            setTitle(
                selectedFile.name.replace(
                    /\.[^.]+$/,
                    ""
                ).slice(0, 200)
            );

        }
    }


/* =========================================================
   USER INTERFACE
   ========================================================= */

    return (

        <Stack spacing={2.5}>

            {/* Header */}

            <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                flexWrap="wrap"
                gap={1}
            >

                <Stack
                    direction="row"
                    spacing={1.5}
                    alignItems="center"
                >

                    <Box
                        sx={{
                            bgcolor: "primary.main",
                            color: "primary.contrastText",
                            borderRadius: 2,
                            p: 1.25,
                            display: "flex",
                        }}
                    >
                        <VideocamRounded />
                    </Box>

                    <Box>

                        <Typography
                            variant="h6"
                            fontWeight={800}
                        >
                            Location Video Intelligence
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            Visual warehouse documentation
                        </Typography>

                    </Box>

                </Stack>

                <Chip
                    icon={<LockRounded />}
                    label="Private"
                    size="small"
                    variant="outlined"
                />

            </Stack>


            {/* Location summary */}

            <Card variant="outlined">

                <CardContent>

                    <Stack spacing={2}>

                        <Stack
                            direction="row"
                            spacing={1}
                            alignItems="center"
                        >

                            <LocationOnRounded
                                color="primary"
                            />

                            <Typography fontWeight={800}>
                                {locationCode}
                            </Typography>

                        </Stack>

                        <Box
                            sx={{
                                display: "grid",
                                gridTemplateColumns:
                                    "repeat(2, 1fr)",
                                gap: 2,
                            }}
                        >

                            <Box>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Location recordings
                                </Typography>

                                <Typography
                                    variant="h4"
                                    fontWeight={800}
                                    color="primary"
                                >
                                    {loading
                                        ? "—"
                                        : videos.length}
                                </Typography>

                            </Box>

                            <Box>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    Pinned recordings
                                </Typography>

                                <Typography
                                    variant="h4"
                                    fontWeight={800}
                                >
                                    {loading
                                        ? "—"
                                        : pinnedCount}
                                </Typography>

                            </Box>

                        </Box>

                    </Stack>

                </CardContent>

            </Card>


            {/* Notifications */}

            {error && (
                <Alert
                    severity="error"
                    onClose={() => setError("")}
                >
                    {error}
                </Alert>
            )}

            {success && (
                <Alert
                    severity="success"
                    onClose={() => setSuccess("")}
                >
                    {success}
                </Alert>
            )}


            {/* Toolbar */}

            <Stack
                direction={{
                    xs: "column",
                    sm: "row",
                }}
                spacing={1}
            >

                {canUpload && (

                    <Button
                        variant="contained"
                        startIcon={<UploadFileRounded />}
                        disabled={uploading}
                        onClick={() =>
                            setShowUpload(
                                (previous) => !previous
                            )
                        }
                    >
                        {showUpload
                            ? "Close Upload"
                            : "Upload Recording"}
                    </Button>

                )}

                <Button
                    variant="outlined"
                    startIcon={<RefreshRounded />}
                    disabled={loading}
                    onClick={refresh}
                >
                    Refresh
                </Button>

            </Stack>


            {/* Upload form */}

            {showUpload && canUpload && (

                <Card variant="outlined">

                    <CardContent>

                        <Stack
                            component="form"
                            spacing={2}
                            onSubmit={handleUpload}
                        >

                            <Typography
                                variant="h6"
                                fontWeight={800}
                            >
                                Document This Location
                            </Typography>

                            <TextField
                                label="Recording title"
                                value={title}
                                onChange={(event) =>
                                    setTitle(event.target.value)
                                }
                                required
                                disabled={uploading}
                                fullWidth
                                slotProps={{
                                    htmlInput: {
                                        maxLength: 200,
                                    },
                                }}
                            />

                            <TextField
                                select
                                label="Recording category"
                                value={category}
                                onChange={(event) =>
                                    setCategory(
                                        event.target.value as VideoCategory
                                    )
                                }
                                disabled={uploading}
                                fullWidth
                            >

                                {VIDEO_CATEGORIES.map(
                                    (item) => (

                                        <MenuItem
                                            key={item}
                                            value={item}
                                        >
                                            {formatVideoCategory(item)}
                                        </MenuItem>

                                    )
                                )}

                            </TextField>

                            <TextField
                                label="Description"
                                value={description}
                                onChange={(event) =>
                                    setDescription(
                                        event.target.value
                                    )
                                }
                                multiline
                                minRows={3}
                                disabled={uploading}
                                fullWidth
                                placeholder="Describe the inventory condition, discrepancy, safety concern or inspection."
                            />

                            <Stack
                                direction={{
                                    xs: "column",
                                    sm: "row",
                                }}
                                spacing={1}
                            >

                                <Button
                                    component="label"
                                    variant="outlined"
                                    startIcon={
                                        <UploadFileRounded />
                                    }
                                    disabled={uploading}
                                    fullWidth
                                >

                                    Choose Video

                                    <input
                                        hidden
                                        type="file"
                                        accept="video/mp4,video/quicktime,video/webm"
                                        disabled={uploading}
                                        onChange={(event) =>
                                            selectFile(
                                                event.target.files?.[0] ??
                                                null
                                            )
                                        }
                                    />

                                </Button>

                                <Button
                                    component="label"
                                    variant="outlined"
                                    startIcon={
                                        <CameraAltRounded />
                                    }
                                    disabled={uploading}
                                    fullWidth
                                >

                                    Record Video

                                    <input
                                        hidden
                                        type="file"
                                        accept="video/*"
                                        capture="environment"
                                        disabled={uploading}
                                        onChange={(event) =>
                                            selectFile(
                                                event.target.files?.[0] ??
                                                null
                                            )
                                        }
                                    />

                                </Button>

                            </Stack>

                            {file && (

                                <Alert severity="info">

                                    {file.name}

                                    {" · "}

                                    {formatFileSize(file.size)}

                                </Alert>

                            )}

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                MP4, MOV or WebM.
                                Maximum file size: 50 MB.
                            </Typography>

                            <Alert severity="info">
                                Record only authorized warehouse
                                activity. Avoid capturing personal
                                or confidential information
                                unnecessarily.
                            </Alert>

                            <Button
                                type="submit"
                                variant="contained"
                                size="large"
                                disabled={
                                    uploading ||
                                    !file ||
                                    !title.trim()
                                }
                                startIcon={
                                    uploading
                                        ? <CircularProgress size={18} />
                                        : <VideocamRounded />
                                }
                            >

                                {uploading
                                    ? "Uploading..."
                                    : "Save Location Recording"}

                            </Button>

                        </Stack>

                    </CardContent>

                </Card>

            )}


            {/* Video player */}

            {selected && (

                <Card
                    variant="outlined"
                    sx={{
                        overflow: "hidden",
                        borderRadius: 3,
                    }}
                >

                    <Box
                        sx={{
                            bgcolor: "#0F172A",
                            minHeight: 240,
                            display: "grid",
                            placeItems: "center",
                        }}
                    >

                        {playerLoading ? (

                            <CircularProgress
                                sx={{
                                    color: "#FFFFFF",
                                }}
                            />

                        ) : playbackUrl ? (

                            <Box
                                component="video"
                                ref={videoRef}
                                key={playbackUrl}
                                src={playbackUrl}
                                controls
                                playsInline
                                preload="metadata"
                                sx={{
                                    width: "100%",
                                    maxHeight: 600,
                                    display: "block",
                                    bgcolor: "#000000",
                                }}
                                onError={() =>
                                    setError(
                                        "Playback failed. Refresh the secure video link or try an MP4 recording."
                                    )
                                }
                            />

                        ) : (

                            <Typography color="#FFFFFF">
                                Video unavailable
                            </Typography>

                        )}

                    </Box>

                    <CardContent>

                        <Stack spacing={2}>

                            <Stack
                                direction="row"
                                alignItems="flex-start"
                                justifyContent="space-between"
                                gap={1}
                            >

                                <Typography
                                    variant="h6"
                                    fontWeight={800}
                                    sx={{
                                        overflowWrap:
                                            "anywhere",
                                    }}
                                >
                                    {selected.title}
                                </Typography>

                                {canManage && (

                                    <Stack direction="row">

                                        <Tooltip
                                            title={
                                                selected.is_pinned
                                                    ? "Unpin recording"
                                                    : "Pin recording"
                                            }
                                        >

                                            <span>

                                                <IconButton
                                                    disabled={managing}
                                                    color={
                                                        selected.is_pinned
                                                            ? "primary"
                                                            : "default"
                                                    }
                                                    onClick={() =>
                                                        void handlePin(
                                                            selected
                                                        )
                                                    }
                                                >
                                                    <PushPinRounded />
                                                </IconButton>

                                            </span>

                                        </Tooltip>

                                        <Tooltip title="Archive recording">

                                            <span>

                                                <IconButton
                                                    disabled={managing}
                                                    onClick={() =>
                                                        void handleArchive(
                                                            selected
                                                        )
                                                    }
                                                >
                                                    <ArchiveRounded />
                                                </IconButton>

                                            </span>

                                        </Tooltip>

                                    </Stack>

                                )}

                            </Stack>

                            <Stack
                                direction="row"
                                flexWrap="wrap"
                                gap={1}
                            >

                                <Chip
                                    size="small"
                                    color="primary"
                                    variant="outlined"
                                    label={formatVideoCategory(
                                        selected.category
                                    )}
                                />

                                <Chip
                                    size="small"
                                    label={formatFileSize(
                                        selected.file_size_bytes
                                    )}
                                />

                                {selected.is_pinned && (

                                    <Chip
                                        size="small"
                                        icon={<PushPinRounded />}
                                        label="Pinned"
                                    />

                                )}

                            </Stack>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                {formatDate(
                                    selected.recorded_at
                                )}
                            </Typography>

                            {selected.description && (

                                <Typography variant="body2">
                                    {selected.description}
                                </Typography>

                            )}

                            <Button
                                size="small"
                                startIcon={<RefreshRounded />}
                                disabled={playerLoading}
                                onClick={() =>
                                    void selectVideo(selected)
                                }
                            >
                                Refresh Secure Playback Link
                            </Button>

                            <Divider />


                            {/* Investigation notes */}

                            <Stack
                                direction="row"
                                spacing={1}
                                alignItems="center"
                            >

                                <CommentRounded
                                    color="primary"
                                />

                                <Typography fontWeight={800}>
                                    Investigation Notes
                                </Typography>

                                <Chip
                                    size="small"
                                    label={comments.length}
                                />

                            </Stack>

                            {comments.length === 0 && (

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    No investigation notes yet.
                                </Typography>

                            )}

                            {comments.map((item) => (

                                <Box
                                    key={item.id}
                                    sx={{
                                        p: 1.5,
                                        borderRadius: 2,
                                        bgcolor: "action.hover",
                                    }}
                                >

                                    <Typography
                                        variant="body2"
                                        sx={{
                                            overflowWrap:
                                                "anywhere",
                                        }}
                                    >
                                        {item.content}
                                    </Typography>

                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        flexWrap="wrap"
                                        gap={1}
                                    >

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {formatDate(
                                                item.created_at
                                            )}
                                        </Typography>

                                        {item.timestamp_seconds !== null && (

                                            <Button
                                                size="small"
                                                startIcon={
                                                    <PlayCircleRounded />
                                                }
                                                onClick={() => {

                                                    const player =
                                                        videoRef.current;

                                                    if (player) {

                                                        player.currentTime =
                                                            item.timestamp_seconds ?? 0;

                                                    }

                                                }}
                                            >
                                                {formatTimestamp(
                                                    item.timestamp_seconds
                                                )}
                                            </Button>

                                        )}

                                    </Stack>

                                </Box>

                            ))}

                            {canUpload && (

                                <Stack
                                    component="form"
                                    spacing={1}
                                    onSubmit={handleComment}
                                >

                                    <TextField
                                        label="Add investigation note"
                                        value={comment}
                                        onChange={(event) =>
                                            setComment(
                                                event.target.value
                                            )
                                        }
                                        multiline
                                        minRows={2}
                                        disabled={commenting}
                                        fullWidth
                                        slotProps={{
                                            htmlInput: {
                                                maxLength: 2000,
                                            },
                                        }}
                                        helperText="Notes are linked to the current playback timestamp when available."
                                    />

                                    <Button
                                        type="submit"
                                        variant="contained"
                                        disabled={
                                            commenting ||
                                            !comment.trim()
                                        }
                                    >
                                        {commenting
                                            ? "Saving Note..."
                                            : "Add Investigation Note"}
                                    </Button>

                                </Stack>

                            )}

                        </Stack>

                    </CardContent>

                </Card>

            )}


            {/* Video history */}

            <Divider />

            <Typography
                variant="h6"
                fontWeight={800}
            >
                Location Video History
            </Typography>


            {/* Search */}

            <TextField
                size="small"
                placeholder="Search location recordings..."
                value={search}
                onChange={(event) =>
                    setSearch(event.target.value)
                }
                fullWidth
                slotProps={{
                    input: {
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchRounded />
                            </InputAdornment>
                        ),
                    },
                }}
            />

            <TextField
                select
                size="small"
                label="Filter by category"
                value={categoryFilter}
                onChange={(event) =>
                    setCategoryFilter(
                        event.target.value
                    )
                }
                fullWidth
            >

                <MenuItem value="all">
                    All Categories
                </MenuItem>

                {VIDEO_CATEGORIES.map((item) => (

                    <MenuItem
                        key={item}
                        value={item}
                    >
                        {formatVideoCategory(item)}
                    </MenuItem>

                ))}

            </TextField>

            <Typography
                variant="caption"
                color="text.secondary"
            >
                Showing {filteredVideos.length} of{" "}
                {videos.length} loaded recordings
            </Typography>


            {/* Loading and empty states */}

            {loading ? (

                <Box
                    sx={{
                        display: "grid",
                        placeItems: "center",
                        py: 4,
                    }}
                >
                    <CircularProgress size={32} />
                </Box>

            ) : filteredVideos.length === 0 ? (

                <Card variant="outlined">

                    <CardContent>

                        <Stack
                            spacing={1.5}
                            alignItems="center"
                            sx={{ py: 3 }}
                        >

                            <VideocamRounded
                                sx={{
                                    fontSize: 52,
                                    color: "text.secondary",
                                }}
                            />

                            <Typography fontWeight={800}>
                                {videos.length === 0
                                    ? "No Location Recordings"
                                    : "No Matching Recordings"}
                            </Typography>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                                textAlign="center"
                            >
                                {videos.length === 0
                                    ? "Authorized employees can document inventory, inspections and warehouse exceptions at this storage location."
                                    : "Try another search or recording category."}
                            </Typography>

                            {canUpload && videos.length === 0 && (

                                <Button
                                    variant="contained"
                                    startIcon={
                                        <VideocamRounded />
                                    }
                                    onClick={() =>
                                        setShowUpload(true)
                                    }
                                >
                                    Add First Recording
                                </Button>

                            )}

                        </Stack>

                    </CardContent>

                </Card>

            ) : (

                <Stack spacing={1}>

                    {filteredVideos.map((video) => (

                        <Card
                            key={video.id}
                            variant="outlined"
                            sx={{
                                borderRadius: 2,
                                borderColor:
                                    selected?.id === video.id
                                        ? "primary.main"
                                        : "divider",
                            }}
                        >

                            <Button
                                fullWidth
                                color="inherit"
                                disabled={managing}
                                onClick={() =>
                                    void selectVideo(video)
                                }
                                sx={{
                                    p: 1.5,
                                    textTransform: "none",
                                    justifyContent: "flex-start",
                                    textAlign: "left",
                                }}
                            >

                                <Stack
                                    direction="row"
                                    spacing={2}
                                    alignItems="center"
                                    width="100%"
                                >

                                    <Box
                                        sx={{
                                            width: 76,
                                            height: 76,
                                            bgcolor: "#1E293B",
                                            color: "#FFFFFF",
                                            borderRadius: 2,
                                            display: "grid",
                                            placeItems: "center",
                                            flexShrink: 0,
                                        }}
                                    >

                                        <PlayCircleRounded
                                            sx={{
                                                fontSize: 38,
                                            }}
                                        />

                                    </Box>

                                    <Box
                                        sx={{
                                            flex: 1,
                                            minWidth: 0,
                                        }}
                                    >

                                        <Typography
                                            fontWeight={800}
                                            sx={{
                                                overflowWrap:
                                                    "anywhere",
                                            }}
                                        >
                                            {video.title}
                                        </Typography>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            display="block"
                                        >
                                            {formatVideoCategory(
                                                video.category
                                            )}
                                        </Typography>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            display="block"
                                        >
                                            {formatDate(
                                                video.recorded_at
                                            )}
                                        </Typography>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                        >
                                            {formatFileSize(
                                                video.file_size_bytes
                                            )}
                                        </Typography>

                                    </Box>

                                    {video.is_pinned && (

                                        <PushPinRounded
                                            color="primary"
                                            fontSize="small"
                                        />

                                    )}

                                </Stack>

                            </Button>

                        </Card>

                    ))}

                </Stack>

            )}

            <Typography
                variant="caption"
                color="text.secondary"
                textAlign="center"
            >
                WCM Intelligence · Location Video Intelligence
            </Typography>

        </Stack>

    );

}


/* =========================================================
   EXPORTED COMPONENT
   ========================================================= */

export function LocationVideoReel({
    locationCode,
}: LocationVideoReelProps) {

    const warehouseId = useAtomValue(
        activeWarehouseIdAtom
    );

    const canUpload = useAtomValue(
        canOperateWarehouseAtom
    );

    const role = useAtomValue(
        warehouseRoleAtom
    );

    const canManage =
        role === "owner" ||
        role === "admin";

    if (!warehouseId || !locationCode) {

        return (

            <Alert severity="info">
                Select an authorized warehouse storage
                location to view its video history.
            </Alert>

        );

    }

    return (

        <ReelContent
            key={`${warehouseId}:${locationCode}`}
            warehouseId={warehouseId}
            locationCode={locationCode}
            canUpload={canUpload}
            canManage={canManage}
        />

    );

}

export default LocationVideoReel;