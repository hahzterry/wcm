import { supabase } from "../lib/supabase";

export const VIDEO_CATEGORIES = [
    "general",
    "inventory_verification",
    "cycle_count",
    "damage_report",
    "safety_inspection",
    "shift_handoff",
    "misplaced_inventory",
    "rack_inspection",
    "exception_investigation",
    "receiving",
    "shipping",
    "maintenance",
] as const;

export type VideoCategory =
    typeof VIDEO_CATEGORIES[number];

export interface LocationVideo {
    id: string;
    warehouse_id: string;
    location_code: string;
    title: string;
    description: string | null;
    category: VideoCategory;
    storage_path: string;
    thumbnail_path: string | null;
    mime_type: string | null;
    file_size_bytes: number | null;
    duration_seconds: number | null;
    uploaded_by: string | null;
    recorded_at: string;
    is_pinned: boolean;
    status: string;
    created_at: string;
}

export interface VideoComment {
    id: string;
    warehouse_id: string;
    video_id: string;
    user_id: string;
    content: string;
    timestamp_seconds: number | null;
    created_at: string;
}

const VIDEO_BUCKET = "location-videos";

export const MAX_VIDEO_SIZE = 50 * 1024 * 1024;

const ALLOWED_VIDEO_TYPES = [
    "video/mp4",
    "video/quicktime",
    "video/webm",
];

export function formatVideoCategory(
    category: string
): string {
    return category
        .split("_")
        .map(
            (word) =>
                word.charAt(0).toUpperCase() +
                word.slice(1)
        )
        .join(" ");
}

export async function getLocationVideos(
    warehouseId: string,
    locationCode: string
): Promise<LocationVideo[]> {
    const { data, error } = await supabase
        .from("location_videos")
        .select("*")
        .eq("warehouse_id", warehouseId)
        .eq("location_code", locationCode)
        .eq("status", "ready")
        .order("is_pinned", {
            ascending: false,
        })
        .order("recorded_at", {
            ascending: false,
        })
        .limit(100);

    if (error) throw error;

    return (data ?? []) as LocationVideo[];
}

export async function getVideoPlaybackUrl(
    storagePath: string
): Promise<string> {
    const { data, error } = await supabase.storage
        .from(VIDEO_BUCKET)
        .createSignedUrl(storagePath, 900);

    if (error) throw error;

    return data.signedUrl;
}

export async function uploadLocationVideo({
    warehouseId,
    locationCode,
    file,
    title,
    description,
    category = "general",
}: {
    warehouseId: string;
    locationCode: string;
    file: File;
    title: string;
    description?: string;
    category?: VideoCategory;
}): Promise<LocationVideo> {

    if (!title.trim()) {
        throw new Error("Video title is required.");
    }

    if (title.trim().length > 200) {
        throw new Error(
            "Video title cannot exceed 200 characters."
        );
    }

    if (!warehouseId || !locationCode) {
        throw new Error(
            "A warehouse location is required."
        );
    }

    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
        throw new Error(
            "Supported formats are MP4, MOV and WebM."
        );
    }

    if (file.size === 0 || file.size > MAX_VIDEO_SIZE) {
        throw new Error(
            "Video must be between 1 byte and 50 MB."
        );
    }

    if (!VIDEO_CATEGORIES.includes(category)) {
        throw new Error("Invalid video category.");
    }

    const {
        data: authData,
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !authData.user) {
        throw new Error("Authentication required.");
    }

    const {
        data: location,
        error: locationError,
    } = await supabase
        .from("locations")
        .select("code, is_mapped")
        .eq("warehouse_id", warehouseId)
        .eq("code", locationCode)
        .single();

    if (locationError) throw locationError;

    if (!location?.is_mapped) {
        throw new Error(
            "Videos must be linked to a mapped storage location."
        );
    }

    const extension =
        file.type === "video/quicktime"
            ? "mov"
            : file.type === "video/webm"
                ? "webm"
                : "mp4";

    const videoId = crypto.randomUUID();

    const storagePath =
        `${warehouseId}/` +
        `${encodeURIComponent(locationCode)}/` +
        `${videoId}.${extension}`;

    const { error: metadataError } = await supabase
        .from("location_videos")
        .insert({
            id: videoId,
            warehouse_id: warehouseId,
            location_code: locationCode,
            title: title.trim(),
            description: description?.trim() || null,
            category,
            storage_path: storagePath,
            mime_type: file.type,
            file_size_bytes: file.size,
            uploaded_by: authData.user.id,
            recorded_at: new Date().toISOString(),
            status: "processing",
        });

    if (metadataError) throw metadataError;

    try {
        const { error: uploadError } =
            await supabase.storage
                .from(VIDEO_BUCKET)
                .upload(storagePath, file, {
                    contentType: file.type,
                    cacheControl: "3600",
                    upsert: false,
                });

        if (uploadError) throw uploadError;

        const { data, error } = await supabase
            .from("location_videos")
            .update({
                status: "ready",
            })
            .eq("warehouse_id", warehouseId)
            .eq("id", videoId)
            .select()
            .single();

        if (error) throw error;

        return data as LocationVideo;

    } catch (error) {

        const { error: statusError } = await supabase
            .from("location_videos")
            .update({
                status: "failed",
            })
            .eq("warehouse_id", warehouseId)
            .eq("id", videoId);

        if (statusError) {
            console.error(
                "Unable to mark failed video:",
                statusError
            );
        }

        throw error;
    }
}

export async function getVideoComments(
    warehouseId: string,
    videoId: string
): Promise<VideoComment[]> {
    const { data, error } = await supabase
        .from("location_video_comments")
        .select("*")
        .eq("warehouse_id", warehouseId)
        .eq("video_id", videoId)
        .order("created_at", {
            ascending: true,
        })
        .limit(200);

    if (error) throw error;

    return (data ?? []) as VideoComment[];
}

export async function addVideoComment(
    warehouseId: string,
    videoId: string,
    content: string,
    timestampSeconds?: number
): Promise<VideoComment> {

    const text = content.trim();

    if (!text || text.length > 2000) {
        throw new Error(
            "Comments must contain 1–2,000 characters."
        );
    }

    if (
        timestampSeconds !== undefined &&
        (
            !Number.isFinite(timestampSeconds) ||
            timestampSeconds < 0
        )
    ) {
        throw new Error("Invalid video timestamp.");
    }

    const {
        data: authData,
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !authData.user) {
        throw new Error("Authentication required.");
    }

    const { data, error } = await supabase
        .from("location_video_comments")
        .insert({
            warehouse_id: warehouseId,
            video_id: videoId,
            user_id: authData.user.id,
            content: text,
            timestamp_seconds: timestampSeconds ?? null,
        })
        .select()
        .single();

    if (error) throw error;

    return data as VideoComment;
}

export async function archiveLocationVideo(
    warehouseId: string,
    videoId: string
) {
    const { data, error } = await supabase
        .from("location_videos")
        .update({
            status: "archived",
        })
        .eq("warehouse_id", warehouseId)
        .eq("id", videoId)
        .select("id")
        .single();

    if (error) throw error;

    return data;
}

export async function setLocationVideoPinned(
    warehouseId: string,
    videoId: string,
    pinned: boolean
) {
    const { data, error } = await supabase
        .from("location_videos")
        .update({
            is_pinned: pinned,
        })
        .eq("warehouse_id", warehouseId)
        .eq("id", videoId)
        .select()
        .single();

    if (error) throw error;

    return data as LocationVideo;
}