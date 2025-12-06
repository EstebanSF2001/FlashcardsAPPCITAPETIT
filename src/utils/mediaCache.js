
const audioCache = new Map();
const imageCache = new Map();

/**
 * Gets a cached URL for audio or creates a new one and caches it.
 * @param {string} id - Unique identifier for the audio (e.g. cardId)
 * @param {Blob} blob - The audio Blob
 * @returns {string} The object URL
 */
export function getCachedAudioUrl(id, blob) {
    if (audioCache.has(id)) {
        return audioCache.get(id);
    }
    const url = URL.createObjectURL(blob);
    audioCache.set(id, url);
    return url;
}

/**
 * Gets a cached URL for an image or creates a new one and caches it.
 * @param {string} id - Unique identifier (e.g. cardId + index/name)
 * @param {Blob} blob - The image Blob
 * @returns {string} The object URL
 */
export function getCachedImageUrl(id, blob) {
    if (imageCache.has(id)) {
        return imageCache.get(id);
    }
    const url = URL.createObjectURL(blob);
    imageCache.set(id, url);
    return url;
}


/**
 * Converts a base64 string to a Blob.
 * @param {string} base64 - Base64 string (without data: prefix if possible, or handle it)
 * @param {string} mimeType - Mime type of the blob
 * @returns {Blob}
 */
export function base64ToBlob(base64, mimeType = "application/octet-stream") {
    // Strip data url prefix if present
    const base64Clean = base64.replace(/^data:.*,/, "");
    const binary = atob(base64Clean);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mimeType });
}

/**
 * Clears all cached URLs and revokes them to free memory.
 * Useful when component unmounts for a long time or app resets.
 */
export function clearMediaCache() {
    audioCache.forEach(url => URL.revokeObjectURL(url));
    audioCache.clear();

    imageCache.forEach(url => URL.revokeObjectURL(url));
    imageCache.clear();
}
