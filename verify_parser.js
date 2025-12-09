
import { parseBulkMixedQuestions } from './src/utils/importUtils.js';

const testInput = `
Concepto *D* / Definición [keyword] $ Pista # Nota
Lista : Item 1 / Item 2 $ PistaLista # NotaLista
&Bibliografía& Referencia bibliográfica # Nota oculta
Pregunta Simple / Respuesta Simple
Concepto *C* / Clasificación 1 / Clasificación 2
Pregunta Mala /
`;

try {
    const result = parseBulkMixedQuestions(testInput);
    console.log("Parsed Cards:", JSON.stringify(result.cards, null, 2));
    console.log("Ignored Count:", result.ignoredCount);
} catch (e) {
    console.error("Error parsing:", e);
}
