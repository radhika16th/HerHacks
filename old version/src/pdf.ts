import * as pdfjs from 'pdfjs-dist'; // PDF reader
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export type PDFDoc = pdfjs.PDFDocumentProxy;

export interface SlideData {
    index: number; // position used by the viewer
    text: string; // searchable text extracted from the PDF page
    cue: string; // optional words the presenter associates with this slide
    visualDescription: string; // optional description of the slide's visual content
    sources: string[]; // optional list of sources for the slide's content
    aspect: number; 
}

// Read pages in deck order
export async function openPdf(data: ArrayBuffer) {
    const doc = await pdfjs.getDocument({ data }).promise; // wait for a readable document

    try {
        // A deck needs at least one page for the viewer to select

        if (!doc.numPages) {
            throw new Error('The PDF contains no pages.');
        }

        const slides: SlideData[] = [];

        // Extract text and aspect ratio for each page in the PDF
        for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
            const page = await doc.getPage(pageNumber);

            // Get the page's dimensions and text content
            const { width, height } = page.getViewport({ scale: 1 });
            const content = await page.getTextContent();

            // normalize the text by: joining all items, replacing multiple spaces with a single space, and trimming whitespace
            const text = content.items
                .map((item) => ('str' in item ? item.str : ''))
                .join(' ') 
                .replace(/\s+/g, ' ')
                .trim();

            // Extract URLs from annotations and printed text, filtering out duplicates and invalid URLs
            const annotations = await page.getAnnotations();
            const printedUrls = text.match(/https?:\/\/[^\s<>"\]]+/gi) ?? [];

            // Combine the extracted URLs and filter out duplicates and invalid URLs
            const candidates = [
                ...annotations.map(link => link.url),
                ...printedUrls.map(link => link.replace(/[.,;]+$/, '')),
            ];

            // Use a Set to store unique, valid URLs
            const sources = new Set<string>();

            // Filter out invalid URLs and add valid ones to the sources set
            for (const value of candidates) {
                if (typeof value !== 'string') continue;

                // Attempt to create a URL object to validate the URL
                try {
                    const url = new URL(value);
                    if (url.protocol === 'https:' || url.protocol === 'http:') {
                        sources.add(url.href);
                    }
                } catch {
                    // Skip incomplete URLs.
                }
            }

            // Store the slide data in the slides array
            slides.push({
                index: pageNumber - 1,
                text, 
                cue: '', 
                visualDescription: '',
                sources: [...sources],
                aspect: width / height, 
            });
        }

        return { doc, slides }; 
    } catch (error) {
        await doc.destroy(); 
        throw error; 
    }
}
