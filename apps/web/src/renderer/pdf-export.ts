// Client-side PDF export: one page holding just the map, sized to it. The map SVG is drawn on a
// canvas (so user-entered Unicode text is rendered by the browser), then embedded as a JPEG in a
// small deterministic PDF container. No map content leaves the browser.

import { type WardleyMap } from '@wardley-canvas/core/domain/types';
import { exportSize, type ExportTheme, renderMapSVG } from './svg-export';

/** Pixels are rendered at this multiple of the export size, so the PDF stays sharp when zoomed. */
const RASTER_SCALE = 3;
/** CSS pixels to PDF points (1px = 0.75pt), so the page has the map's natural size. */
const PX_TO_PT = 0.75;

export interface PdfExportOptions {
  theme?: ExportTheme;
}

export interface RasterPdfPage {
  jpeg: Uint8Array;
  /** Image size in pixels */
  width: number;
  height: number;
  /** Page size in PDF points */
  pointWidth: number;
  pointHeight: number;
}

const encoder = new TextEncoder();

const n2 = (v: number) => String(Math.round(v * 100) / 100);

function ascii(value: string): Uint8Array {
  return encoder.encode(value);
}

function concat(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

/** Build a standards-compatible PDF from full-page RGB JPEG images, one per page. */
export function buildRasterPdf(pages: RasterPdfPage[]): Uint8Array {
  if (pages.length === 0) throw new Error('PDF requires at least one page');

  const objects: Uint8Array[] = [];
  objects.push(ascii('<< /Type /Catalog /Pages 2 0 R >>'));
  const kids = pages.map((_, index) => `${3 + index * 3} 0 R`).join(' ');
  objects.push(ascii(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`));

  pages.forEach((page, index) => {
    const pageNumber = 3 + index * 3;
    const imageNumber = pageNumber + 1;
    const contentNumber = pageNumber + 2;
    const w = n2(page.pointWidth);
    const h = n2(page.pointHeight);
    const content = ascii(`q\n${w} 0 0 ${h} 0 0 cm\n/Im0 Do\nQ\n`);

    objects.push(
      ascii(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] ` +
          `/Resources << /XObject << /Im0 ${imageNumber} 0 R >> >> /Contents ${contentNumber} 0 R >>`,
      ),
    );
    objects.push(
      concat([
        ascii(
          `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} ` +
            `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\nstream\n`,
        ),
        page.jpeg,
        ascii('\nendstream'),
      ]),
    );
    objects.push(
      concat([ascii(`<< /Length ${content.length} >>\nstream\n`), content, ascii('endstream')]),
    );
  });

  const chunks: Uint8Array[] = [
    ascii('%PDF-1.4\n'),
    new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]),
  ];
  const offsets: number[] = [0];
  let length = chunks.reduce((sum, chunk) => sum + chunk.length, 0);

  objects.forEach((object, index) => {
    offsets.push(length);
    const wrapped = concat([ascii(`${index + 1} 0 obj\n`), object, ascii('\nendobj\n')]);
    chunks.push(wrapped);
    length += wrapped.length;
  });

  const xrefOffset = length;
  const xref = [
    `xref\n0 ${objects.length + 1}\n`,
    '0000000000 65535 f \n',
    ...offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`),
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  ].join('');
  chunks.push(ascii(xref));
  return concat(chunks);
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml' }));
    const image = new window.Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not render map for PDF'));
    };
    image.src = url;
  });
}

function jpegOf(source: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    source.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Could not encode PDF page'));
          return;
        }
        blob.arrayBuffer().then((buffer) => resolve(new Uint8Array(buffer)), reject);
      },
      'image/jpeg',
      0.92,
    );
  });
}

export async function renderMapPdf(map: WardleyMap, options: PdfExportOptions = {}): Promise<Blob> {
  const theme = options.theme ?? 'light';
  await document.fonts.ready;
  const size = exportSize();
  const image = await loadImage(renderMapSVG(map, { theme, background: true }));
  const el = document.createElement('canvas');
  el.width = size.width * RASTER_SCALE;
  el.height = size.height * RASTER_SCALE;
  el.getContext('2d')!.drawImage(image, 0, 0, el.width, el.height);
  const page: RasterPdfPage = {
    jpeg: await jpegOf(el),
    width: el.width,
    height: el.height,
    pointWidth: size.width * PX_TO_PT,
    pointHeight: size.height * PX_TO_PT,
  };
  return new Blob([buildRasterPdf([page]) as BlobPart], { type: 'application/pdf' });
}
