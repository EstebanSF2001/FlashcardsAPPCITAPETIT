/**
 * Actualiza los parámetros de repetición espaciada según una calidad (SM-2 simplificado).
 */
export function updateCardWithQuality(card, quality) {
    // Copia para no mutar el original
    let easeFactor = card.easeFactor ?? 2.5;
    let intervalDays = card.intervalDays ?? 0;
    let repetitions = card.repetitions ?? 0;

    if (quality <= 2) {
        // Fallo / casi nada
        repetitions = 0;
        intervalDays = 1;
    } else {
        // Respuesta aceptable o buena
        repetitions += 1;
        // Fórmula clásica de SM-2
        const q = quality;
        easeFactor =
            easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
        if (easeFactor < 1.3) easeFactor = 1.3;

        if (repetitions === 1) {
            intervalDays = 1;
        } else if (repetitions === 2) {
            intervalDays = 6;
        } else {
            intervalDays = Math.round(intervalDays * easeFactor);
        }
    }

    const now = new Date();
    const nextReviewDate = new Date(
        now.getTime() + intervalDays * 24 * 60 * 60 * 1000
    );

    return {
        ...card,
        easeFactor,
        intervalDays,
        repetitions,
        nextReview: nextReviewDate.toISOString(),
    };
}

export function mapScoreToRecommendation(score) {
    if (score >= 80) {
        return {
            label: "Coincidencia alta (recomendado: La clavé)",
            quality: 5,
        };
    }
    if (score >= 40) {
        return {
            label: "Coincidencia media (recomendado: A medias)",
            quality: 3,
        };
    }
    return {
        label: "Coincidencia baja (recomendado: Nada que ver)",
        quality: 1,
    };
}
