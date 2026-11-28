import * as pdfjs from 'pdfjs-dist'; // The PDF reader and renderer.
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'; // Vite resolves the worker asset.

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl; // Give PDF.js the matching worker URL.

export type PDFDoc = pdfjs.PDFDocumentProxy; // Handle shared by all slide canvases.

export interface SlideData {
    index: number; // Zero-based position used by the viewer and speech matcher.
    text: string; // Searchable text extracted from the PDF page.
    cue: string; // Optional words the presenter associates with this slide.
    aspect: number; // Page width divided by height, used to fit the preview.
}

// Read pages in deck order so an array index always identifies the corresponding slide.
export async function openPdf(data: ArrayBuffer) {
    const doc = await pdfjs.getDocument({ data }).promise; // Wait for a readable document.

    try {
        // A deck needs at least one page for the viewer to select.

        if (!doc.numPages) {
            throw new Error('The PDF contains no pages.');
        }

        const slides: SlideData[] = []; // Accumulate metadata without rendering any canvases.

        for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
            const page = await doc.getPage(pageNumber); // PDF.js numbers pages starting at one.
            const { width, height } = page.getViewport({ scale: 1 }); // Respect page rotation.
            const content = await page.getTextContent(); // Includes text runs and occasional markers.
            const text = content.items
                .map((item) => ('str' in item ? item.str : '')) // Only text runs contain printable text.
                .join(' ') // Separate adjacent runs.
                .replace(/\s+/g, ' ') // Normalize line breaks and repeated spaces for matching.
                .trim(); // Remove whitespace at the edges.

            slides.push({
                index: pageNumber - 1, // Convert to the viewer's indexing convention.
                text, // Keep the normalized text available even before cues are entered.
                cue: '', // The presenter can fill this in on the Prepare screen.
                aspect: width / height, // Keep each page's own proportions.
            });
        }

        return { doc, slides }; // The store takes ownership of this document.
    } catch (error) {
        await doc.destroy(); // Release the worker if metadata extraction failed partway through.
        throw error; // Let the upload screen report the load failure.
    }
}
