import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define source and destination paths
const sourceDir = path.join(__dirname, 'node_modules', 'vosk-browser', 'dist');
const targetDir = path.join(__dirname, 'public', 'vosk');
const filesToCopy = ['vosk.js', 'vosk-worker.js', 'vosk-backend.wasm'];

console.log(`📂 Origen: ${sourceDir}`);
console.log(`📂 Destino: ${targetDir}`);

// Ensure target directory exists
if (!fs.existsSync(targetDir)) {
    console.log('🛠️  Creando directorio de destino...');
    try {
        fs.mkdirSync(targetDir, { recursive: true });
    } catch (err) {
        console.error('❌ Error creando el directorio:', err);
        process.exit(1);
    }
}

// Copy files
let successCount = 0;
filesToCopy.forEach(file => {
    const sourceFile = path.join(sourceDir, file);
    const targetFile = path.join(targetDir, file);

    if (fs.existsSync(sourceFile)) {
        try {
            fs.copyFileSync(sourceFile, targetFile);
            console.log(`✅ Copiado: ${file}`);
            successCount++;
        } catch (err) {
            console.error(`❌ Error copiando ${file}:`, err);
        }
    } else {
        // Only warn for worker/wasm if they are missing but vosk.js is found (likely bundled)
        if (file === 'vosk.js') {
            console.error(`❌ Error: No se encontró el archivo principal ${file} en ${sourceDir}`);
        } else {
            console.log(`ℹ️  Nota: No se encontró ${file}. Es posible que esté empaquetado en vosk.js o no sea necesario en esta versión.`);
        }
    }
});

if (successCount > 0) {
    console.log("✅ Archivos de Voz copiados correctamente (o parcialmente).");
} else {
    console.error("❌ No se pudo copiar ningún archivo.");
    process.exit(1);
}
