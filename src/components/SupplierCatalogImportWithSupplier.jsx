import React, { useState, useRef, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { NumberField } from '@/components/ui/number-field';
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import PasosProgreso from '@/components/PasosProgreso';
import { toast } from 'sonner';
import { iniciarImportacion, avanzarImportacion, terminarImportacion, avisoFinal } from '@/lib/importacionFondo';
import DownloadExcelTemplate from '@/components/DownloadExcelTemplate';
import { iaActivada } from '@/lib/modoSinIA';
import { leerTarifaPdf } from '@/lib/tarifaPdf';
import { tieneDescripcion, separarSinDescripcion } from '@/lib/descripcionArticulo';
import { numeroTarifa } from '@/lib/numeroTarifa';
import { leerDescuento, planificarTarifa, mayoresCambios } from '@/lib/planTarifa';

// ── Helpers ───────────────────────────────────────────────────────────────────
function norm(str) {
  return String(str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

const toNumber = numeroTarifa;

const ALIASES_NAME  = ['descripcion', 'descripción', 'nombre', 'producto', 'denominacion', 'designacion', 'detalle', 'concepto', 'item'];
const ALIASES_PRICE = ['pvp', 'precio', 'price', 'tarifa', 'importe', 'coste', 'cost', 'venta', 'eur'];
const ALIASES_CODE  = ['codigo', 'código', 'ref', 'referencia', 'sku', 'cod', 'art'];
const ALIASES_BRAND = ['marca', 'brand', 'fabricante'];
const ALIASES_UNIT  = ['unidad', 'unit', 'ud', 'um', 'medida'];
// Columnas opcionales de imagen/descripción larga: si la tarifa las trae, se
// capturan directamente al importar (antes se perdían siempre, había que
// rellenarlas a mano o con la búsqueda por IA después). Palabras distintas de
// ALIASES_NAME para no confundir la columna de descripción larga con la del
// nombre del producto (que también suele llamarse "Descripción").
const ALIASES_DESC  = ['descripcion larga', 'descripcion completa', 'descripcion detallada', 'observaciones', 'notas', 'caracteristicas', 'especificaciones', 'comentarios', 'notes'];
const ALIASES_IMAGE = ['imagen', 'foto', 'image', 'photo', 'picture', 'url imagen', 'link imagen', 'foto url', 'img'];

/**
 * Parsea Excel/CSV de proveedores.
 * Para Escoda: fila 0 es cabecera con celda A1 = texto legal largo, B1 = "Descripción", C1 = "PVP €"
 * Los datos reales empiezan en fila 1: [código, descripción, precio]
 *
 * Estrategia:
 *   1. Leer como array de arrays (header:1) → control total
 *   2. Buscar en las primeras 20 filas cuál contiene alias de nombre y/o precio
 *   3. Si no se detecta cabecera, usar heurística posicional con la primera fila de datos
 *   4. Fallback fijo: col0=código, col1=nombre, col2=precio (formato Escoda garantizado)
 *
 * Devuelve array de objetos planos, sin límite de filas.
 */
function parseExcel(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, {
          type: 'array',
          // En CSV/TSV/TXT los números se dejan como texto: «9,5» o «1.949,69» los entiende numeroTarifa;
          // si lo leyera la librería, «9,5» se convertiría en 95.
          raw: /\.(csv|tsv|txt)$/i.test(file.name || ''),
          cellDates: false,
          cellStyles: false,
          cellNF: false,
          sheetStubs: false,
          dense: true,
        });
        const ws = wb.Sheets[wb.SheetNames[0]];

        // Leer como array de arrays — sin interpretación de cabeceras
        const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: true, blankrows: false });

        console.log('[Parser] Hoja:', wb.SheetNames[0], '| Filas brutas:', raw.length);
        console.log('[Parser] Fila 0:', JSON.stringify(raw[0]));
        console.log('[Parser] Fila 1:', JSON.stringify(raw[1]));
        console.log('[Parser] Fila 2:', JSON.stringify(raw[2]));

        let hRow = -1;
        let iCode = -1, iName = -1, iPrice = -1, iBrand = -1, iUnit = -1, iDesc = -1, iImage = -1;

        // ── Paso 1: buscar fila de cabecera (primeras 20 filas) ───────────────
        // Para cada fila, inspeccionamos CADA celda buscando alias
        for (let r = 0; r < Math.min(20, raw.length); r++) {
          const row = raw[r];
          if (!row || row.length === 0) continue;

          let fName = -1, fPrice = -1, fCode = -1, fBrand = -1, fUnit = -1, fDesc = -1, fImage = -1;
          row.forEach((cell, idx) => {
            const n = norm(cell);
            if (fName  === -1 && ALIASES_NAME.some(a  => n === a || n.includes(a))) fName  = idx;
            if (fPrice === -1 && ALIASES_PRICE.some(a => n === a || n.includes(a))) fPrice = idx;
            if (fCode  === -1 && ALIASES_CODE.some(a  => n === a || n.includes(a))) fCode  = idx;
            if (fBrand === -1 && ALIASES_BRAND.some(a => n === a || n.includes(a))) fBrand = idx;
            if (fUnit  === -1 && ALIASES_UNIT.some(a  => n === a || n.includes(a))) fUnit  = idx;
            if (fDesc  === -1 && ALIASES_DESC.some(a  => n === a || n.includes(a))) fDesc  = idx;
            if (fImage === -1 && ALIASES_IMAGE.some(a => n === a || n.includes(a))) fImage = idx;
          });

          if (fName !== -1 && fPrice !== -1) {
            hRow = r; iName = fName; iPrice = fPrice; iCode = fCode; iBrand = fBrand; iUnit = fUnit;
            // Columnas de imagen/descripción: solo si no chocan con otra ya detectada.
            const taken = new Set([iName, iPrice, iCode, iBrand, iUnit]);
            iDesc  = (fDesc  !== -1 && !taken.has(fDesc))  ? fDesc  : -1;
            iImage = (fImage !== -1 && !taken.has(fImage)) ? fImage : -1;
            console.log('[Parser] Cabecera en fila', r, '→ col nombre:', iName, '| col precio:', iPrice, '| col código:', iCode, '| col descripción:', iDesc, '| col imagen:', iImage);
            break;
          }
        }

        // ── Paso 2: heurística posicional si no hay cabecera clara ───────────
        if (hRow === -1 || iName === -1 || iPrice === -1) {
          console.log('[Parser] Sin cabecera detectada. Usando heurística posicional.');

          // Primera fila que tenga un número > 0 (primera fila de datos real)
          let dataRow = 1; // Escoda: datos desde fila 1
          for (let r = 0; r < Math.min(20, raw.length); r++) {
            if (raw[r] && raw[r].some(c => typeof c === 'number' && c > 0)) {
              dataRow = r;
              break;
            }
          }

          const sample = raw[dataRow] || [];
          console.log('[Parser] Fila muestra (idx', dataRow, '):', JSON.stringify(sample));

          // Precio: primera columna numérica > 0
          sample.forEach((c, idx) => {
            if (iPrice === -1 && typeof c === 'number' && c > 0) iPrice = idx;
          });
          // Precio desde string si no hay número
          if (iPrice === -1) {
            sample.forEach((c, idx) => {
              const n = toNumber(c);
              if (iPrice === -1 && n !== null && n > 0) iPrice = idx;
            });
          }
          // Nombre: string más larga que no sea el precio
          let maxLen = 0;
          sample.forEach((c, idx) => {
            const s = String(c ?? '').trim();
            if (idx !== iPrice && s.length > maxLen) { maxLen = s.length; iName = idx; }
          });
          // Código: string corta diferente de nombre y precio
          sample.forEach((c, idx) => {
            const s = String(c ?? '').trim();
            if (iCode === -1 && idx !== iName && idx !== iPrice && s.length > 0 && s.length <= 30) iCode = idx;
          });

          hRow = dataRow - 1;
          console.log('[Parser] Heurística → dataRow:', dataRow, '| nombre col:', iName, '| precio col:', iPrice, '| código col:', iCode);
        }

        // ── Paso 3: fallback fijo Escoda (col0=código, col1=nombre, col2=precio) ─
        if (iName === -1 || iPrice === -1) {
          console.log('[Parser] Fallback fijo Escoda: col0=código col1=nombre col2=precio');
          iCode = 0; iName = 1; iPrice = 2;
          // Detectar primera fila válida de datos
          hRow = 0;
          for (let r = 0; r < Math.min(10, raw.length); r++) {
            const row = raw[r];
            if (row && String(row[1] ?? '').trim().length > 2 && toNumber(row[2]) !== null && toNumber(row[2]) > 0) {
              hRow = r - 1;
              break;
            }
          }
        }

        // ── Extraer todos los productos sin límite ────────────────────────────
        const dataStart = Math.max(0, hRow + 1);
        const items = [];
        let skipped = 0;
        let sinDesc = 0;
        const descartadas = []; // filas con algo escrito que no se importan, para enseñarlas
        const descartar = (r, row, motivo) => descartadas.push({ fila: r + 1, codigo: iCode >= 0 ? String(row[iCode] ?? '') : '', nombre: String(row[iName] ?? ''), motivo });

        for (let r = dataStart; r < raw.length; r++) {
          const row = raw[r];

          // Fila vacía o nula → ignorar silenciosamente
          if (!row || row.length === 0) { skipped++; continue; }
          if (row.every(c => c === null || c === undefined || c === '')) { skipped++; continue; }

          const name = String(row[iName] ?? '').trim();
          if (!name && !(toNumber(row[iPrice]) > 0)) { skipped++; continue; } // títulos de sección y similares
          if (!tieneDescripcion(name, iCode >= 0 ? row[iCode] : '')) { skipped++; sinDesc++; descartar(r, row, 'sin descripción'); continue; } // solo números / solo la referencia

          // Ignorar filas que son subcabeceras repetidas
          const n = norm(name);
          if (ALIASES_NAME.some(a => n === a) || ALIASES_PRICE.some(a => n === a) || ALIASES_CODE.some(a => n === a)) {
            skipped++;
            continue;
          }

          const price = toNumber(row[iPrice]);
          if (price === null || price <= 0) { skipped++; descartar(r, row, 'sin precio'); continue; }

          items.push({
            product_code: iCode >= 0 ? String(row[iCode] ?? '').trim() : '',
            product_name: name,
            cost_price:   price,
            brand:        iBrand >= 0 ? String(row[iBrand] ?? '').trim() : '',
            unit:         iUnit  >= 0 ? String(row[iUnit]  ?? '').trim() : 'ud',
            category:     'material',
            // Si la tarifa trae columna de descripción larga o de imagen, se
            // capturan aquí mismo; si no, quedan vacías para rellenar luego
            // (a mano o con "Rellenar imágenes"/"Actualizar desde la web").
            notes:        iDesc  >= 0 ? String(row[iDesc]  ?? '').trim() : '',
            image_url:    iImage >= 0 ? String(row[iImage] ?? '').trim() : '',
          });
        }

        console.log(`[Parser] ✅ Extraídos: ${items.length} | Ignorados: ${skipped}`);
        console.log('[Parser] Muestra:', JSON.stringify(items.slice(0, 3)));
        items.sinDescripcion = sinDesc;
        items.descartadas = descartadas;
        resolve(items);

      } catch (err) {
        console.error('[Parser] ❌ Error fatal:', err);
        reject(err);
      }
    };
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Estima el número de páginas de un PDF contando ocurrencias de "/Page\n" o "Page\r"
 * en el binario. Es una heurística rápida sin librería.
 */
function estimatePdfPages(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const text = new TextDecoder('latin1').decode(bytes);
  // Contar "/Type /Page" que aparece una vez por página en el xref
  const matches = text.match(/\/Type\s*\/Page[^s]/g);
  return matches ? matches.length : 1;
}

// ── Hook temporizador con ETA basado en estimación total ─────────────────────
/**
 * running: boolean — si está activo
 * estimatedTotalSecs: número estimado de segundos totales (calculado antes de empezar)
 *
 * Estrategia:
 *   - Si tenemos estimatedTotalSecs, mostramos cuenta atrás desde esa estimación.
 *   - Cuando progressPct avanza más rápido de lo esperado, ajustamos el ETA
 *     al mínimo entre la cuenta atrás fija y la proyección por velocidad real.
 *   - Nunca muestra tiempo negativo.
 */
function useTimer(running, estimatedTotalSecs = 0) {
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    if (running) {
      startRef.current = Date.now();
      setElapsed(0);
      const tick = () => {
        setElapsed(Math.floor((Date.now() - startRef.current) / 1000));
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(rafRef.current);
      if (!running) setElapsed(0);
    }
    return () => cancelAnimationFrame(rafRef.current);
  }, [running]);

  const fmt = (s) => {
    const sec = Math.max(0, Math.round(s));
    const m = Math.floor(sec / 60);
    const rem = sec % 60;
    return m > 0 ? `${m}m ${rem}s` : `${sec}s`;
  };

  // ETA: combina cuenta atrás fija con proyección por velocidad real
  const eta = (pct) => {
    if (pct <= 0) return estimatedTotalSecs > 0 ? fmt(estimatedTotalSecs) : null;

    // Proyección por velocidad real
    const bySpeed = elapsed > 2 ? Math.round(elapsed / (pct / 100)) - elapsed : null;

    // Cuenta atrás fija desde la estimación inicial
    const byEstimate = estimatedTotalSecs > 0 ? Math.max(0, estimatedTotalSecs - elapsed) : null;

    // Tomar el menor de los dos (el más optimista), para que no suba
    let rem = null;
    if (bySpeed !== null && byEstimate !== null) rem = Math.min(bySpeed, byEstimate);
    else if (bySpeed !== null) rem = bySpeed;
    else if (byEstimate !== null) rem = byEstimate;

    return rem !== null ? fmt(rem) : null;
  };

  return { elapsed, fmt: () => fmt(elapsed), eta };
}

// ── Componente ────────────────────────────────────────────────────────────────
export default function SupplierCatalogImportWithSupplier({ suppliers = [], onImported, supplierIdInicial = '', abierto, onAbiertoChange, sinBoton = false }) {
  const [openInterno, setOpenInterno] = useState(false);
  const controlado = abierto !== undefined;
  const open = controlado ? abierto : openInterno;
  const setOpen = (v) => { if (!controlado) setOpenInterno(v); if (onAbiertoChange) onAbiertoChange(v); };
  const [file, setFile]               = useState(null);
  const [supplierId, setSupplierId]   = useState('');
  const [step, setStep]               = useState('idle'); // idle | extracting | preview | saving | done
  const [parsedCount, setParsedCount] = useState(0);
  const [error, setError]             = useState(null);
  const [progress, setProgress]       = useState('');
  const [margin, setMargin]           = useState(30);
  const [applyIva, setApplyIva]       = useState(false);
  const [ivaRate, setIvaRate]         = useState(21);
  const [fastMode, setFastMode]       = useState(true);
  // Resumen de importación
  const [importSummary, setImportSummary] = useState(null); // { saved, failed: [{index, product_name, product_code, reason}] }
  const [progressPct, setProgressPct] = useState(0);
  // Estado de cada apartado de la importación (para enseñar su barra y su porcentaje).
  const [guardado, setGuardado] = useState({ existentes: { fase: 'espera' }, nuevos: { fase: 'espera' }, actualizados: { fase: 'espera' } });
  const ponGuardado = (k, patch) => setGuardado((g) => ({ ...g, [k]: { ...g[k], ...patch } }));
  const [estimatedSecs, setEstimatedSecs] = useState(0);
  const [failedToRetry, setFailedToRetry] = useState([]);
  // Descuento de compra: general y por familia (comienzo de la referencia). Se recuerda en la ficha del proveedor.
  const [descuento, setDescuento]     = useState('');
  const [familias, setFamilias]       = useState([]);
  const [conservar, setConservar]     = useState(true);
  const [descartadas, setDescartadas] = useState([]);

  const fileRef    = useRef(null);
  const abortRef   = useRef(false);
  // Datos completos viven en ref — no en estado — para no congelar el navegador con 64K ítems
  const parsedRef  = useRef([]);
  const existentesRef = useRef([]);

  useEffect(() => { if (open && supplierIdInicial) setSupplierId(supplierIdInicial); }, [open, supplierIdInicial]);

  const reset = () => {
    abortRef.current = true;
    parsedRef.current = [];
    existentesRef.current = [];
    setConservar(true); setDescartadas([]);
    setFile(null); setStep('idle'); setParsedCount(0);
    setError(null); setProgress(''); setSupplierId(supplierIdInicial || ''); setImportSummary(null); setProgressPct(0); setFastMode(true); setEstimatedSecs(0); setFailedToRetry([]);
    setTimeout(() => { abortRef.current = false; }, 200);
  };

  const selectedSupplier = suppliers.find(s => s.id === supplierId);

  useEffect(() => {
    const p = suppliers.find(s => s.id === supplierId);
    setDescuento(p?.tariff_discount ? String(p.tariff_discount).replace('.', ',') : '');
    setFamilias((p?.tariff_discount_families || []).map(f => ({ prefijo: f.prefix, descuento: String(f.discount).replace('.', ',') })));
    // Solo al cambiar de proveedor: la lista puede refrescarse mientras se escribe.
  }, [supplierId, open]); // eslint-disable-line react-hooks/exhaustive-deps

  const reglas = useMemo(() => {
    const general = leerDescuento(descuento);
    const fam = familias.filter(f => f.prefijo.trim()).map(f => ({ prefijo: f.prefijo.trim().toUpperCase(), descuento: leerDescuento(f.descuento) }));
    return { general, familias: fam, valido: general !== null && fam.every(f => f.descuento !== null) };
  }, [descuento, familias]);

  const planDe = (items, existentes) => planificarTarifa(items, existentes, { general: reglas.general, familias: reglas.familias, margen: Number(margin) || 0, conservar });
  const plan = useMemo(
    () => (step === 'preview' && reglas.valido ? planDe(parsedRef.current, existentesRef.current) : null),
    [step, reglas, margin, conservar] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const destacados = useMemo(() => (plan ? mayoresCambios(plan.cambios) : []), [plan]);

  // Si esta lectura falla se para todo: seguir a ciegas duplicaría la tarifa entera.
  const leerExistentes = async () => {
    const lista = [];
    for (let skip = 0; ; skip += 500) {
      const lote = await base44.entities.SupplierPrice.filter({ supplier_id: supplierId }, null, 500, skip);
      lista.push(...lote);
      if (lote.length < 500) return lista;
    }
  };
  // Hojas de cálculo y tablas de cualquier programa: Excel (.xlsx, .xlsm, .xlsb, .xls), LibreOffice (.ods), CSV/TSV, texto, tablas web (.html) y XML de Excel.
  const isExcel = (f) => /\.(xlsx|xlsm|xlsb|xls|ods|fods|csv|tsv|txt|html?|xml)$/i.test(f?.name || '');
  const isPdf   = (f) => /\.pdf$/i.test(f?.name || '');

  const handleExtract = async () => {
    if (!file || !supplierId) return;
    setError(null);
    setDescartadas([]);
    abortRef.current = false;
    setProgressPct(0);

    try {
      let extracted = [];
      // Un PDF con texto se lee aquí mismo (sin IA, sin internet y de cualquier tamaño); solo si no es legible se recurre a la IA.
      let delPdf = null;
      if (isPdf(file)) {
        setStep('extracting');
        setProgress('Leyendo el PDF...');
        setProgressPct(5);
        try {
          delPdf = await leerTarifaPdf(file, {
            onProgreso: ({ pagina, total, articulos, fotos }) => {
              setProgress(`Leyendo el catálogo: página ${pagina} de ${total} · ${articulos.toLocaleString()} artículos · ${fotos.toLocaleString()} con foto`);
              setProgressPct(5 + Math.round((pagina / total) * 70));
            },
          });
        } catch { delPdf = null; }
      }

      if (isExcel(file)) {
        setStep('extracting');
        setProgress('Leyendo archivo Excel...');
        setProgressPct(10);
        extracted = await parseExcel(file);
        setDescartadas(extracted.descartadas || []);
        if (extracted.sinDescripcion) toast.info(`${extracted.sinDescripcion.toLocaleString('es-ES')} filas sin descripción (solo números) no se importan: no sabemos qué son ni se puede buscar su foto.`, { duration: 9000 });
        setProgressPct(80);

        if (applyIva && ivaRate > 0) {
          extracted = extracted.map(item => ({
            ...item,
            cost_price: item.cost_price != null
              ? Math.round(item.cost_price * (1 + ivaRate / 100) * 100) / 100
              : null,
          }));
        }

      } else if (isPdf(file) && delPdf?.items?.length) {
        extracted = delPdf.items;
        setProgressPct(80);
        if (applyIva && ivaRate > 0) {
          extracted = extracted.map(i => ({ ...i, cost_price: Math.round(i.cost_price * (1 + ivaRate / 100) * 100) / 100 }));
        }
      } else if (isPdf(file) && !iaActivada()) {
        setError('No he podido leer una tabla de precios en este PDF (puede ser una foto escaneada o no tener columnas claras). Pide el Excel al proveedor, o activa la IA en Ajustes para que lo analice.');
        setStep('idle');
        return;
      } else if (isPdf(file)) {
        setStep('extracting');

        const arrayBuffer = await file.arrayBuffer();
        const totalPages = estimatePdfPages(arrayBuffer);
        const fileSizeMB = (file.size / 1024 / 1024).toFixed(1);
        const isLarge = file.size > 10 * 1024 * 1024;

        // ── Subir el PDF completo UNA SOLA VEZ — nunca cortar el binario ────
        setProgress(`Subiendo PDF (${fileSizeMB} MB)...`);
        setProgressPct(3);
        const { file_url: pdfUrl } = await base44.integrations.Core.UploadFile({ file });
        setProgressPct(8);

        // ── Crear chunks lógicos de páginas — todos apuntan a la misma URL ──
        // PDFs grandes usan chunks más pequeños para mayor robustez
        const PAGES_PER_CHUNK = isLarge ? 50 : 100;
        const numChunks = Math.max(1, Math.ceil(totalPages / PAGES_PER_CHUNK));
        const allChunks = [];
        for (let ci = 0; ci < numChunks; ci++) {
          allChunks.push({
            index: ci,
            url: pdfUrl,
            pageFrom: ci * PAGES_PER_CHUNK + 1,
            pageTo: Math.min((ci + 1) * PAGES_PER_CHUNK, totalPages),
            totalPages,
          });
        }

        const totalChunks = allChunks.length;
        const secsPerChunk = fastMode ? 20 : 40;
        // Para procesamiento paralelo, el tiempo total es aprox totalChunks/CONCURRENCY * secsPerChunk
        const CONCURRENCY = isLarge ? 3 : 2;
        setEstimatedSecs(Math.ceil(totalChunks / CONCURRENCY) * secsPerChunk);

        if (isLarge) {
          setProgress(`PDF grande (${fileSizeMB} MB, ~${totalPages} pág.) — procesando ${totalChunks} fragmentos en paralelo...`);
        }

        const responseSchema = {
          type: 'object',
          properties: {
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  product_name: { type: 'string' },
                  product_code: { type: 'string' },
                  brand: { type: 'string' },
                  cost_price: { type: 'number' },
                  unit: { type: 'string' },
                  category: { type: 'string' },
                  notes: { type: 'string' },
                },
              },
            },
          },
        };

        // ── Función que analiza un chunk con reintentos automáticos ──────────
        const analyzeChunk = async (chunk, attempt = 0) => {
          const rangeLabel = totalChunks > 1 ? `, páginas ${chunk.pageFrom} a ${chunk.pageTo}` : '';
          // Modo rápido: sigue ignorando descripciones largas a propósito (más
          // veloz). Modo completo: además del precio, pide una descripción
          // breve por producto si el catálogo la trae junto a la tabla.
          const fastPrompt = `SOLO extrae filas de tablas de precios de este PDF${totalChunks > 1 ? `, céntrate en las páginas ${chunk.pageFrom} a ${chunk.pageTo}` : ''}. Ignora imágenes, logos y texto descriptivo. Para cada fila de tabla devuelve: product_code (referencia/código), product_name (descripción/nombre), cost_price (precio numérico sin €, obligatorio), unit (unidad). Omite filas sin precio. Sé exhaustivo.`;
          const fullPrompt = `Extrae TODOS los productos del catálogo PDF del proveedor "${selectedSupplier?.name || ''}"${totalChunks > 1 ? `, analizando las páginas ${chunk.pageFrom} a ${chunk.pageTo}` : ''}. Para cada producto devuelve: product_name, product_code, brand, cost_price (número sin €), unit, category (clima/refrigeracion/electrico/solar/fontaneria/material/otro), y notes (descripción breve del producto si el catálogo la incluye junto al precio; si no hay, déjalo vacío). No omitas ningún producto.`;
          try {
            const result = await base44.integrations.Core.InvokeLLM({
              model: 'gemini_3_flash',
              prompt: fastMode ? fastPrompt : fullPrompt,
              file_urls: [chunk.url],
              response_json_schema: responseSchema,
            });
            return (result?.items || []).filter(i => i?.product_name && i.cost_price > 0);
          } catch (err) {
            if (attempt < 2 && !abortRef.current) {
              // Esperar antes de reintentar: 3s en primer reintento, 8s en segundo
              await new Promise(r => setTimeout(r, attempt === 0 ? 3000 : 8000));
              return analyzeChunk(chunk, attempt + 1);
            }
            console.warn(`[PDF] Chunk ${chunk.index} (pág. ${chunk.pageFrom}-${chunk.pageTo}) falló tras ${attempt + 1} intentos:`, err.message);
            return []; // chunk fallido → devuelve vacío en lugar de abortar todo
          }
        };

        // ── Procesamiento paralelo con concurrencia controlada ───────────────
        let completedChunks = 0;
        const chunkResults = new Array(totalChunks).fill(null);

        // Procesar en lotes de CONCURRENCY chunks simultáneos
        for (let i = 0; i < totalChunks; i += CONCURRENCY) {
          if (abortRef.current) break;
          const batch = allChunks.slice(i, i + CONCURRENCY);

          setProgress(
            `Analizando fragmentos ${i + 1}–${Math.min(i + CONCURRENCY, totalChunks)} de ${totalChunks}` +
            ` (${extracted.length} productos encontrados)...`
          );

          // Lanzar todos los chunks del lote en paralelo
          const batchResults = await Promise.all(batch.map(chunk => analyzeChunk(chunk)));

          batchResults.forEach((items, bi) => {
            chunkResults[i + bi] = items;
          });

          completedChunks += batch.length;
          setProgressPct(Math.round(8 + (completedChunks / totalChunks) * 85));

          // Acumular resultados en orden (para evitar duplicados de frontera)
          extracted = [];
          const seenCodes = new Set();
          for (const items of chunkResults) {
            if (!items) continue;
            for (const item of items) {
              const key = item.product_code ? item.product_code.trim().toLowerCase() : null;
              if (key && seenCodes.has(key)) continue;
              if (key) seenCodes.add(key);
              extracted.push(item);
            }
          }
          setParsedCount(extracted.length);
        }

        if (applyIva && ivaRate > 0) {
          extracted = extracted.map(i => ({ ...i, cost_price: Math.round(i.cost_price * (1 + ivaRate / 100) * 100) / 100 }));
        }
      }

      if (extracted.length === 0) {
        setError('No se encontraron productos con precio válido. Abre la consola (F12 → Console) y busca "[Parser]" para ver los logs de diagnóstico.');
        setStep('idle');
        return;
      }

      setProgressPct(100);
      // Guardar en ref (no en estado) para evitar re-renders con 64K ítems
      {
        const { validos, descartados } = separarSinDescripcion(extracted);
        if (descartados.length) toast.info(`${descartados.length.toLocaleString('es-ES')} artículos sin descripción (solo números) no se importan: no sabemos qué son ni se puede buscar su foto.`, { duration: 9000 });
        extracted = validos;
      }
      if (extracted.length === 0) {
        setError('Todas las filas leídas venían sin descripción (solo números). Revisa que la columna de nombre o descripción esté bien elegida.');
        setStep('idle');
        return;
      }
      parsedRef.current = extracted;
      setProgress('Comparando con la tarifa guardada...');
      try {
        existentesRef.current = await leerExistentes();
      } catch {
        setError('No se ha podido leer la tarifa que ya tienes guardada, así que no se ha importado nada. Comprueba la conexión e inténtalo de nuevo.');
        setStep('idle');
        return;
      }
      setParsedCount(extracted.length);
      setStep('preview');
      setProgress('');
      setProgressPct(0);

    } catch (err) {
      setError('Error al procesar el archivo. Inténtalo de nuevo.');
      setStep('idle');
    }
  };

  // Guardar la tarifa: sigue trabajando en segundo plano aunque se cierre la ventana, con su avance
  // abajo a la derecha y un aviso al terminar (éxito, o los errores para revisarlos).
  const handleSave = async (soloFilas = null) => {
    const idFondo = iniciarImportacion(`Importando tarifa${selectedSupplier?.name ? ` · ${selectedSupplier.name}` : ''}`);
    try {
      await guardarTarifa(idFondo, soloFilas);
    } catch (e) {
      toast.error('La importación se ha interrumpido', { description: String(e?.message || e), duration: Infinity });
      setError(String(e?.message || e)); setStep('idle');
    } finally {
      terminarImportacion(idFondo);
    }
  };

  /** Guarda el plan. `soloFilas` (índices) limita el guardado a las que fallaron la vez anterior. */
  const guardarTarifa = async (idFondo, soloFilas = null) => {
    setStep('saving');
    setProgressPct(0);
    setGuardado({ existentes: { fase: 'activo' }, nuevos: { fase: 'espera' }, actualizados: { fase: 'espera' } });
    setProgress('Cargando productos existentes...');
    const existentes = await leerExistentes();
    ponGuardado('existentes', { fase: 'hecho', hechos: existentes.length, total: existentes.length });

    let { nuevos, cambios, iguales } = planDe(parsedRef.current, existentes);
    if (soloFilas) {
      nuevos = nuevos.filter(n => soloFilas.has(n.idx));
      cambios = cambios.filter(c => soloFilas.has(c.idx));
      iguales = 0;
    }
    const total = nuevos.length + cambios.length;
    let saved = 0; let updated = 0;
    const fallidos = [];
    const anotarFallo = (x, e) => fallidos.push({ index: x.idx + 1, product_name: x.item.product_name || '—', product_code: x.item.product_code || '—', reason: e?.message || 'Error' });
    const avanzar = (texto) => {
      const pct = total ? (saved + updated + fallidos.length) / total * 100 : 100;
      setProgressPct(Math.round(pct));
      setProgress(texto);
      avanzarImportacion(idFondo, { pct, detalle: texto });
      onImported && onImported(saved + updated, true);
    };
    const E = base44.entities.SupplierPrice;
    // Por lotes; si uno falla, en grupos más pequeños y al final uno a uno para saber cuál es.
    const enLotes = async (lista, enviar, contar, tam = 200) => {
      for (let i = 0; i < lista.length; i += tam) {
        if (abortRef.current) return;
        const lote = lista.slice(i, i + tam);
        try {
          await enviar(lote);
          contar(lote.length);
        } catch (e) {
          if (lote.length === 1) { anotarFallo(lote[0], e); contar(0); }
          else await enLotes(lote, enviar, contar, lote.length > 20 ? 20 : 1);
        }
      }
    };

    ponGuardado('nuevos', { fase: nuevos.length ? 'activo' : 'hecho', hechos: 0, total: nuevos.length });
    ponGuardado('actualizados', { fase: 'espera', hechos: 0, total: cambios.length });
    await enLotes(nuevos, (lote) => E.bulkCreate(lote.map(({ item, datos }) => ({
      supplier_id: supplierId,
      supplier_name: selectedSupplier?.name || '',
      product_name: item.product_name || 'Sin nombre',
      product_code: item.product_code || '',
      unit: item.unit || 'ud',
      category: item.category || 'material',
      notes: item.notes || '',
      image_url: item.image_url || '',
      brand: item.brand || '',
      is_active: true,
      ...datos,
    }))), (n) => {
      saved += n;
      ponGuardado('nuevos', { hechos: saved + fallidos.length });
      avanzar(`Guardando nuevos: ${saved.toLocaleString('es-ES')} / ${nuevos.length.toLocaleString('es-ES')}`);
    });
    const fallosNuevos = fallidos.length;
    ponGuardado('nuevos', { fase: 'hecho', hechos: nuevos.length });
    ponGuardado('actualizados', { fase: cambios.length ? 'activo' : 'hecho' });
    await enLotes(cambios, (lote) => E.bulkUpdate(lote.map(({ id, datos }) => ({ id, ...datos }))), (n) => {
      updated += n;
      ponGuardado('actualizados', { hechos: updated + fallidos.length - fallosNuevos });
      avanzar(`Actualizando precios: ${updated.toLocaleString('es-ES')} / ${cambios.length.toLocaleString('es-ES')}`);
    });
    ponGuardado('actualizados', { fase: 'hecho', hechos: cambios.length });

    // Recordar los descuentos para la próxima tarifa de este proveedor (si falla, la tarifa ya está guardada).
    try {
      await base44.entities.Supplier.update(supplierId, {
        tariff_discount: reglas.general,
        tariff_discount_families: reglas.familias.map(f => ({ prefix: f.prefijo, discount: f.descuento })),
      });
      if (selectedSupplier) {
        selectedSupplier.tariff_discount = reglas.general;
        selectedSupplier.tariff_discount_families = reglas.familias.map(f => ({ prefix: f.prefijo, discount: f.descuento }));
      }
    } catch { toast.info('La tarifa está guardada, pero no se han podido recordar los descuentos del proveedor.'); }

    setImportSummary(prev => (soloFilas && prev
      ? { ...prev, saved: prev.saved + saved, updated: prev.updated + updated, failed: fallidos }
      : { saved, updated, iguales, failed: fallidos, total: total + iguales }));
    setFailedToRetry(fallidos); // Guardar para reintento
    setStep('done');
    onImported && onImported(saved + updated, false);
    const aviso = !total && !soloFilas
      ? { tipo: 'ok', titulo: 'La tarifa ya estaba al día', detalle: `${iguales.toLocaleString('es-ES')} artículos sin cambios.` }
      : avisoFinal({ proveedor: selectedSupplier?.name || '', guardados: saved, actualizados: updated, fallidos, total });
    if (aviso.tipo === 'ok') toast.success(aviso.titulo, { description: aviso.detalle, duration: 10000 });
    else if (aviso.tipo === 'aviso') toast.warning(aviso.titulo, { description: aviso.detalle, duration: Infinity });
    else toast.error(aviso.titulo, { description: aviso.detalle, duration: Infinity });
  };

  const isLoadingStep = ['extracting', 'saving'].includes(step);
  const timer = useTimer(isLoadingStep, estimatedSecs);

  const n = (x) => x.toLocaleString('es-ES');
  const eur = (x) => `${Number(x).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  const cambiarFamilia = (i, k, v) => setFamilias(fs => fs.map((f, j) => (j === i ? { ...f, [k]: v } : f)));
  const claseCampo = (mal) => `h-9 w-24 rounded-md border bg-white px-2 text-sm ${mal ? 'border-red-500' : 'border-gray-300'}`;
  const bloqueDescuentos = (
    <div className="space-y-2 rounded-lg border border-gray-200 p-3" data-prueba="descuentos">
      <label className="block text-sm font-medium text-gray-700">
        {step === 'idle' ? '5. ' : ''}Tu descuento de compra (%)
        <input type="text" inputMode="decimal" value={descuento} placeholder="0" data-prueba="descuento-general"
          onChange={e => setDescuento(e.target.value)} className={`mt-1 block ${claseCampo(leerDescuento(descuento) === null)}`} />
      </label>
      <p className="text-xs text-gray-500">Si el archivo trae precios de venta al público (PVP), pon aquí el descuento que te hace el proveedor. Coste = PVP menos descuento. Déjalo a 0 si ya son tus precios.</p>
      {familias.map((f, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
          <span>Referencias que empiezan por</span>
          <input type="text" aria-label="Comienzo de la referencia" value={f.prefijo} placeholder="AA" data-prueba={`familia-prefijo-${i}`}
            onChange={e => cambiarFamilia(i, 'prefijo', e.target.value)} className={claseCampo(false)} />
          <input type="text" inputMode="decimal" aria-label="Descuento de esas referencias" value={f.descuento} placeholder="0" data-prueba={`familia-descuento-${i}`}
            onChange={e => cambiarFamilia(i, 'descuento', e.target.value)} className={claseCampo(leerDescuento(f.descuento) === null)} />
          <span>%</span>
          <button type="button" onClick={() => setFamilias(fs => fs.filter((_, j) => j !== i))} className="px-2 py-1 text-xs text-red-600 underline">Quitar</button>
        </div>
      ))}
      <button type="button" onClick={() => setFamilias(fs => [...fs, { prefijo: '', descuento: '' }])} data-prueba="anadir-familia"
        className="py-1 text-sm font-medium text-purple-700 underline">Añadir descuento por familia</button>
      {!reglas.valido && <p className="text-xs text-red-600">El descuento tiene que ser un número de 0 a menos de 100.</p>}
    </div>
  );

  return (
    <>
      {!sinBoton && (
        <Button onClick={() => { reset(); setOpen(true); }} className="gap-2 bg-purple-700 hover:bg-purple-800 text-white">
          <FileSpreadsheet className="w-4 h-4" />
          Importar tarifa de proveedor
        </Button>
      )}

      <Dialog open={open} onOpenChange={o => {
        // Mientras se guarda, cerrar la ventana NO para la importación: sigue en segundo plano.
        if (step === 'saving') { setOpen(o); return; }
        if (!isLoadingStep) { setOpen(o); if (!o) reset(); }
      }}>
        <DialogContent className="max-w-2xl w-[95vw] max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-purple-600" />
              Importar tarifa de proveedor
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">

            {/* ── Config (idle) ── */}
            {step === 'idle' && (
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">1. Selecciona el proveedor</label>
                  <Select value={supplierId} onValueChange={setSupplierId}>
                    <SelectTrigger><SelectValue placeholder="Elige el proveedor..." /></SelectTrigger>
                    <SelectContent>
                      {suppliers.map(s => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-blue-800">📋 Formatos aceptados</p>
                    <p className="text-xs text-blue-600 mt-0.5">
                      <span className="font-bold text-emerald-700">⚡ Excel (.xlsx, .xls, CSV)</span> — instantáneo, sin IA, ilimitado<br/>
                      <span className="text-emerald-700 font-bold">📄 PDF con texto</span> — se lee en el momento, sin IA. Si es una foto escaneada, solo con la IA activada
                    </p>
                  </div>
                  <div className="flex-shrink-0"><DownloadExcelTemplate size="sm" /></div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">2. Sube el archivo</label>
                  <div
                    className="border-2 border-dashed border-purple-200 rounded-xl p-8 text-center cursor-pointer hover:border-purple-400 hover:bg-purple-50 transition-colors"
                    onClick={() => fileRef.current?.click()}
                    onDragOver={e => e.preventDefault()}
                    onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) { setFile(f); setError(null); } }}
                  >
                    <Upload className="w-10 h-10 text-purple-400 mx-auto mb-3" />
                    <p className="font-semibold text-gray-700">Arrastra o haz clic para subir</p>
                    <p className="text-sm text-gray-400 mt-1">PDF (tabla o catálogo), Excel, LibreOffice (.ods), CSV, TXT o tabla web (.html)</p>
                    {file && (
                      <div className="mt-3 inline-flex items-center gap-2 bg-purple-100 text-purple-800 px-3 py-1.5 rounded-lg text-sm font-medium">
                        <FileSpreadsheet className="w-4 h-4" /> {file.name}
                      </div>
                    )}
                    <input ref={fileRef} type="file" accept=".pdf,.xlsx,.xlsm,.xlsb,.xls,.ods,.fods,.csv,.tsv,.txt,.html,.htm,.xml" className="hidden"
                     onChange={async e => {
                       const f = e.target.files[0];
                       if (!f) return;

                       // PDFs de cualquier tamaño: se dividen automáticamente en partes

                       setFile(f);
                       setError(null);
                     }} />
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-2">
                  <label className="text-sm font-medium text-amber-800 block">3. IVA de los precios</label>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => setApplyIva(false)}
                      className={`flex-1 py-2 px-3 rounded-lg border text-sm font-medium transition-colors ${!applyIva ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>
                      Dejarlos como vienen
                    </button>
                    <button type="button" onClick={() => setApplyIva(true)}
                      className={`flex-1 py-2 px-3 rounded-lg border text-sm font-medium transition-colors ${applyIva ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>
                      Sumarles el IVA
                    </button>
                  </div>
                  <p className="text-xs text-amber-700">Lo normal es dejarlos como vienen, sin IVA: el IVA ya se añade en presupuestos y facturas.</p>
                  {applyIva && (
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-amber-700">Tipo IVA:</label>
                      <select value={ivaRate} onChange={e => setIvaRate(parseInt(e.target.value))}
                        className="text-sm border border-amber-300 rounded px-2 py-1 bg-white">
                        <option value={21}>21%</option>
                        <option value={10}>10%</option>
                        <option value={4}>4%</option>
                      </select>
                    </div>
                  )}
                </div>

                {file && isPdf(file) && (
                  <div className="border border-gray-200 rounded-xl overflow-hidden">
                    <div className="flex">
                      <button
                        type="button"
                        onClick={() => setFastMode(true)}
                        className={`flex-1 flex flex-col items-center gap-1 px-3 py-3 text-sm font-medium transition-colors border-r ${fastMode ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                      >
                        <span className="text-lg">⚡</span>
                        <span className="font-bold">Modo rápido</span>
                        <span className={`text-[10px] leading-tight text-center ${fastMode ? 'text-blue-100' : 'text-gray-400'}`}>
                          Solo tablas de precios<br/>~15–30 seg.
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFastMode(false)}
                        className={`flex-1 flex flex-col items-center gap-1 px-3 py-3 text-sm font-medium transition-colors ${!fastMode ? 'bg-purple-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                      >
                        <span className="text-lg">🔍</span>
                        <span className="font-bold">Modo completo</span>
                        <span className={`text-[10px] leading-tight text-center ${!fastMode ? 'text-purple-100' : 'text-gray-400'}`}>
                          Incluye marca, categoría<br/>~30–90 seg.
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">
                    4. Margen de venta: <span className="text-purple-700 font-bold">{margin}%</span>
                  </label>
                  <NumberField decimals={false} value={margin}
                    onChange={v => setMargin(v)} className="w-32" />
                </div>
                {bloqueDescuentos}
              </div>
            )}

            {/* ── Cargando ── */}
            {isLoadingStep && (
              <div className="bg-purple-50 border border-purple-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Loader2 className="w-6 h-6 text-purple-600 animate-spin" />
                    <div>
                      <p className="font-semibold text-purple-800 text-sm">
                        {step === 'extracting' ? 'Analizando archivo...' : 'Procesando productos...'}
                      </p>
                      {progress && <p className="text-xs text-purple-600 mt-0.5">{progress}</p>}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1.5 bg-purple-100 text-purple-700 px-2.5 py-1 rounded-full font-mono text-sm font-semibold">
                      <span>⏱</span>
                      {timer.fmt()}
                    </div>
                    {progressPct > 5 && timer.eta(progressPct) && (
                      <p className="text-xs text-purple-600 mt-1.5 font-medium">Quedan ~{timer.eta(progressPct)}</p>
                    )}
                  </div>
                </div>

                {/* Barra de progreso con contador */}
                {(progressPct > 0 || step === 'saving') && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-purple-600 font-medium">
                      <span>Progreso: {progressPct}%</span>
                      <span>{parsedCount.toLocaleString()} productos analizados</span>
                    </div>
                    <div className="w-full bg-purple-200 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="h-2.5 bg-purple-600 rounded-full transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                )}
                {step === 'saving' && (
                  <button type="button" onClick={() => setOpen(false)} data-prueba="seguir-en-segundo-plano"
                    className="w-full rounded-lg border border-purple-300 bg-white px-3 py-2 text-sm font-medium text-purple-700 hover:bg-purple-50">
                    Seguir trabajando · la importación continúa en segundo plano
                  </button>
                )}
                <PasosProgreso pasos={step === 'saving' ? [
                  { id: 'existentes', label: 'Leer la tarifa actual', ...guardado.existentes },
                  { id: 'nuevos', label: 'Guardar productos nuevos', ...guardado.nuevos },
                  { id: 'actualizados', label: 'Actualizar precios', ...guardado.actualizados },
                ] : [
                  { id: 'leer', label: 'Leer y analizar el archivo', fase: 'activo', hechos: parsedCount || 0, total: null },
                  { id: 'guardar', label: 'Guardar en la tarifa', fase: 'espera' },
                ]} />
              </div>
            )}

            {/* ── Error ── */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex gap-3">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {/* ── Botón extraer ── */}
            {step === 'idle' && file && supplierId && !error && reglas.valido && (
              <Button onClick={handleExtract} className="w-full bg-purple-600 hover:bg-purple-700 gap-2 text-base">
                <FileSpreadsheet className="w-4 h-4" />
                {isExcel(file) ? 'Leer archivo e importar productos' : 'Extraer productos con IA'}
              </Button>
            )}

            {/* ── Preview (confirmación) ── */}
            {step === 'preview' && parsedCount > 0 && (
              <div className="space-y-4" data-prueba="vista-previa">
                <div>
                  <p className="text-lg font-bold text-gray-900">{n(parsedCount)} artículos leídos</p>
                  <p className="text-sm text-gray-600">Tarifa de <strong>{selectedSupplier?.name}</strong>. Todavía no se ha guardado nada.</p>
                  {applyIva && <p className="text-xs text-amber-700">Con el IVA del {ivaRate}% sumado a los precios.</p>}
                </div>
                {bloqueDescuentos}
                {existentesRef.current.length > 0 && (
                  <label className="flex items-start gap-2 text-sm text-gray-700">
                    <input type="checkbox" checked={conservar} onChange={e => setConservar(e.target.checked)} className="mt-1" data-prueba="conservar" />
                    <span>Mantener el descuento y el margen que ya tiene cada artículo guardado. Si lo quitas, se aplican a todos los de arriba y el margen del {margin}%.</span>
                  </label>
                )}
                {plan && (
                  <>
                    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-prueba="resumen-plan">
                      {[['Nuevos', plan.nuevos.length], ['Suben de coste', plan.suben], ['Bajan de coste', plan.bajan], ['Sin cambios', plan.iguales]].map(([t, v]) => (
                        <div key={t} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                          <dd className="text-xl font-bold text-gray-900">{n(v)}</dd>
                          <dt className="text-xs text-gray-600">{t}</dt>
                        </div>
                      ))}
                    </dl>
                    {plan.noVienen > 0 && <p className="text-sm text-gray-600">{n(plan.noVienen)} artículos guardados no vienen en este archivo. Se quedan como están.</p>}
                    <div className="overflow-x-auto" hidden={!plan.nuevos.length && !plan.cambios.length}>
                      <table className="w-full text-sm" data-prueba="muestra">
                        <caption className="pb-1 text-left font-medium text-gray-700">{destacados.length ? 'Mayores cambios de coste' : 'Muestra de artículos'}</caption>
                        <thead><tr className="border-b text-left text-xs text-gray-500">
                          <th className="py-1 pr-2">Artículo</th>
                          <th className="px-2 text-right">{destacados.length ? 'Antes' : 'PVP'}</th>
                          <th className="px-2 text-right">{destacados.length ? 'Ahora' : 'Coste'}</th>
                          <th className="pl-2 text-right">{destacados.length ? 'Cambio' : 'Venta'}</th>
                        </tr></thead>
                        <tbody>
                          {(destacados.length
                            ? destacados.map(d => [d.codigo, d.nombre, eur(d.antes), eur(d.ahora), `${d.pct > 0 ? '+' : ''}${d.pct.toLocaleString('es-ES', { maximumFractionDigits: 1 })}%`])
                            : [...plan.nuevos, ...plan.cambios].slice(0, 5).map(x => [x.item.product_code, x.item.product_name, eur(x.datos.pvp_price), eur(x.datos.cost_price), eur(x.datos.sale_price)])
                          ).map((c, i) => (
                            <tr key={i} className="border-b border-gray-100 align-top">
                              <td className="py-1.5 pr-2"><span className="font-mono text-xs text-gray-500">{c[0]}</span><br />{c[1]}</td>
                              <td className="whitespace-nowrap px-2 py-1.5 text-right tabular-nums">{c[2]}</td>
                              <td className="whitespace-nowrap px-2 py-1.5 text-right font-semibold tabular-nums">{c[3]}</td>
                              <td className="whitespace-nowrap py-1.5 pl-2 text-right tabular-nums">{c[4]}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {!plan.nuevos.length && !plan.cambios.length && <p className="text-sm font-medium text-emerald-700">La tarifa ya está al día: no hay nada que guardar.</p>}
                  </>
                )}
                {descartadas.length > 0 && (
                  <details className="text-sm text-gray-700" data-prueba="descartadas">
                    <summary className="cursor-pointer">{n(descartadas.length)} {descartadas.length === 1 ? 'fila no se importa' : 'filas no se importan'}</summary>
                    <ul className="mt-1 max-h-40 overflow-y-auto text-xs text-gray-600">
                      {descartadas.slice(0, 200).map(d => <li key={d.fila}>Fila {d.fila}: {d.codigo} {d.nombre} ({d.motivo})</li>)}
                    </ul>
                  </details>
                )}

                <Button onClick={() => handleSave()} disabled={!plan || !(plan.nuevos.length + plan.cambios.length)} data-prueba="guardar-tarifa"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 gap-2 text-base py-3">
                  <CheckCircle className="w-4 h-4" />
                  Guardar {n(plan ? plan.nuevos.length + plan.cambios.length : 0)} artículos
                </Button>

                <Button variant="outline" onClick={reset} className="w-full">
                  Cancelar
                </Button>
              </div>
            )}

            {/* ── Done ── */}
            {step === 'done' && importSummary && (
              <div className="space-y-4">
                {/* Cabecera resumen */}
                <div className={`rounded-xl p-5 text-center border ${importSummary.failed.length === 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                  <CheckCircle className={`w-10 h-10 mx-auto mb-2 ${importSummary.failed.length === 0 ? 'text-emerald-500' : 'text-amber-500'}`} />
                  <p className={`text-2xl font-bold ${importSummary.failed.length === 0 ? 'text-emerald-800' : 'text-amber-800'}`}>
                    {(importSummary.saved + (importSummary.updated || 0) + (importSummary.iguales || 0)).toLocaleString()} / {importSummary.total.toLocaleString()} procesados
                  </p>
                  <p className="text-sm text-gray-600 mt-1">en tarifa de <strong>{selectedSupplier?.name}</strong></p>
                </div>

                {/* KPIs rápidos */}
                <div className="grid grid-cols-4 gap-2">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-center">
                    <p className="text-xl font-bold text-emerald-700">{importSummary.saved.toLocaleString()}</p>
                    <p className="text-xs text-emerald-600 font-medium">Nuevos ✓</p>
                  </div>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center">
                    <p className="text-xl font-bold text-blue-700">{(importSummary.updated || 0).toLocaleString()}</p>
                    <p className="text-xs text-blue-600 font-medium">Actualizados</p>
                  </div>
                  <div className={`border rounded-lg p-3 text-center ${importSummary.failed.length > 0 ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'}`}>
                    <p className={`text-xl font-bold ${importSummary.failed.length > 0 ? 'text-red-700' : 'text-gray-400'}`}>{importSummary.failed.length.toLocaleString()}</p>
                    <p className={`text-xs font-medium ${importSummary.failed.length > 0 ? 'text-red-600' : 'text-gray-400'}`}>Con error</p>
                  </div>
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-center">
                    <p className="text-xl font-bold text-purple-700">
                      {importSummary.total > 0 ? Math.round((importSummary.saved + (importSummary.updated || 0) + (importSummary.iguales || 0)) / importSummary.total * 100) : 0}%
                    </p>
                    <p className="text-xs text-purple-600 font-medium">Éxito</p>
                  </div>
                </div>

                {/* Lista de fallos */}
                {importSummary.failed.length > 0 && (
                  <div className="border border-red-200 rounded-xl overflow-hidden">
                    <div className="bg-red-50 px-4 py-2.5 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-red-500" />
                      <p className="text-sm font-semibold text-red-700">{importSummary.failed.length} filas con error — revisa y corrige</p>
                    </div>
                    <div className="max-h-52 overflow-y-auto divide-y divide-red-50">
                      {importSummary.failed.map((f, i) => (
                        <div key={i} className="px-4 py-2 flex items-start gap-3 text-xs bg-white hover:bg-red-50 transition-colors">
                          <span className="text-gray-400 font-mono w-10 flex-shrink-0">F{f.index}</span>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-800 truncate">{f.product_name}</p>
                            {f.product_code && f.product_code !== '—' && (
                              <p className="text-gray-400">Cód: {f.product_code}</p>
                            )}
                          </div>
                          <span className="text-red-500 text-right flex-shrink-0 max-w-[140px] break-words">{f.reason}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {importSummary.failed.length === 0 && (
                   <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-center text-sm text-emerald-700 font-medium">
                     ✅ Importación perfecta — sin ningún error
                   </div>
                 )}

                {importSummary.failed.length > 0 && failedToRetry.length > 0 && (
                  <Button onClick={() => handleSave(new Set(failedToRetry.map(f => f.index - 1)))} className="w-full bg-amber-600 hover:bg-amber-700 gap-2">
                    <Loader2 className="w-4 h-4" />
                    Reintentar {failedToRetry.length} productos fallidos
                  </Button>
                )}

                <Button onClick={() => { setOpen(false); reset(); }} className="w-full bg-emerald-600 hover:bg-emerald-700">
                  Cerrar
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}