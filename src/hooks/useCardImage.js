import { useState, useEffect } from "react";

export function useCardImage(card) {
    const [resolvedSrc, setResolvedSrc] = useState(null);

    useEffect(() => {
        if (!card) {
            setResolvedSrc(null);
            return;
        }

        const coverImage = card.coverImage;
        if (!coverImage) {
            setResolvedSrc(null);
            return;
        }

        // Check if it's a web URL or existing base64
        const isBase64 = coverImage.startsWith("data:");
        const isWeb = coverImage.startsWith("http");
        // Check if it looks like a local path (Windows or Unix)
        const isLocal = coverImage.startsWith("file:") ||
            coverImage.startsWith("/") ||
            coverImage.match(/^[a-zA-Z]:\\/);

        if (isBase64 || (isWeb && !isLocal)) {
            setResolvedSrc(coverImage);
            return;
        }

        // It is a local path. Try to resolve via cartadatoMedia
        if (isLocal && window.cartadatoMedia?.getImagesForCard) {
            // We set to null initially to avoid "Not allowed to load local resource" 
            // while we fetch the safe version.
            setResolvedSrc(null);

            window.cartadatoMedia.getImagesForCard(card.id).then((res) => {
                if (res?.ok && Array.isArray(res.images)) {
                    // Try to match by filename if possible
                    const targetName = coverImage.split(/[/\\]/).pop();

                    const match = res.images.find(img => img.fileName === targetName);
                    if (match && (match.dataUrl || match.base64)) {
                        setResolvedSrc(match.dataUrl || match.base64);
                    } else if (res.images.length > 0) {
                        // Fallback to first available if specific file not found
                        // (Common if coverImage path is stale but image exists in store)
                        setResolvedSrc(res.images[0].dataUrl || res.images[0].base64);
                    }
                }
            }).catch(err => {
                console.error("Error resolving card image:", err);
            });
        } else {
            // If we can't resolve it (no API), we can't show it.
            // But we avoid setting it to the path to prevent console errors.
            console.warn("Cannot resolve local image path without cartadatoMedia:", coverImage);
            setResolvedSrc(null);
        }

    }, [card?.id, card?.coverImage]);

    return resolvedSrc;
}
