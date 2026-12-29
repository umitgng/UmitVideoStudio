const VIDEO_EXTENSIONS = [".mp4", ".webm"];

/** True for short video clips; everything else (png, jpg, webp, ...) is treated as an image. */
export const isVideoFile = (file: string): boolean => VIDEO_EXTENSIONS.some((ext) => file.toLowerCase().endsWith(ext));
