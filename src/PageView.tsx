import { useEffect, useRef, useState } from 'react';
import type { RenderTask } from 'pdfjs-dist';
import type { PDFDoc } from './pdf';

interface PageViewProps {
    doc: PDFDoc; // The document shared by thumbnails, preview, and presentation.
    index: number; // Zero-based slide to draw.
    aspect: number; // Width divided by height for this page.
}

export function PageView({ doc, index, aspect }: PageViewProps) {
    const container = useRef<HTMLDivElement>(null); // Measure the space allocated by the layout.
    const canvas = useRef<HTMLCanvasElement>(null); // Draw the PDF page into this element.
    const [size, setSize] = useState({ width: 0, height: 0 }); // Wait for the first layout measurement.

    useEffect(() => {
        const element = container.current; // Capture the mounted wrapper once.

        if (!element) {
            return; // Observe only a mounted DOM node.
        }

        const observer = new ResizeObserver(([entry]) => {
            const { width, height } = entry.contentRect; // Available space in CSS pixels.

            setSize({ width, height }); // Refit the slide whenever that space changes.
        });

        observer.observe(element); // Covers resizes in the editor and fullscreen.
        return () => observer.disconnect(); // Stop listening when this preview unmounts.
    }, []);

    useEffect(() => {
        const surface = canvas.current; // Use the canvas associated with this effect.

        if (!surface || !size.width || !size.height) {
            return; // The page needs a measurable target.
        }

        const context = surface.getContext('2d'); // PDF.js paints with a 2D drawing context.

        if (!context) {
            return; // Skip drawing if 2D rendering is unavailable.
        }

        const width = Math.min(size.width, size.height * aspect); // Fit the whole page inside the box.
        let obsolete = false; // A newer slide may be requested while getPage is pending.
        let task: RenderTask | undefined; // Cleanup can cancel a render once it has started.

        async function draw(target: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
            const page = await doc.getPage(index + 1); // PDF.js uses one-based page numbers.

            if (obsolete) {
                return; // Never paint an old page onto the new slide.
            }

            const natural = page.getViewport({ scale: 1 }); // Measure the unscaled page.
            const scale = (width * (window.devicePixelRatio || 1)) / natural.width; // Keep text sharp on HiDPI screens.
            const viewport = page.getViewport({ scale }); // Pixel dimensions for the actual bitmap.

            target.width = Math.floor(viewport.width); // Allocate the horizontal backing pixels.
            target.height = Math.floor(viewport.height); // Allocate the vertical backing pixels.
            target.style.width = width + 'px'; // Show the bitmap at its intended layout width.
            target.style.height = width / aspect + 'px'; // Preserve page proportions.
            task = page.render({ canvasContext: ctx, viewport }); // Start drawing into this canvas.
            await task.promise; // Surface any failure through the handler below.
        }

        void draw(surface, context).catch((error) => {
            if (!obsolete) {
                console.error('Could not render slide', index + 1, error); // Ignore expected cancellations.
            }
        });

        return () => {
            obsolete = true; // Invalidate any pending page lookup.
            task?.cancel(); // Stop active drawing before reusing the canvas.
        };
    }, [doc, index, aspect, size]); // Redraw when the page or available space changes.

    return (
        <div className="pv" ref={container}>
            {/* The wrapper centers the canvas inside any of the three viewer layouts. */}
            <canvas ref={canvas} aria-label={`Slide ${index + 1}`} />
        </div>
    );
}
