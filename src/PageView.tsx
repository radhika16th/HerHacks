import { useEffect, useRef, useState } from 'react';
import type { RenderTask } from 'pdfjs-dist';
import type { PDFDoc } from './pdf';

interface PageViewProps {
    doc: PDFDoc; // instance of the PDF document
    index: number; // index of the slide to draw
    aspect: number; // aspect ratio of the slide (width / height)
}

export function PageView({ doc, index, aspect }: PageViewProps) {
    const container = useRef<HTMLDivElement>(null); 
    const canvas = useRef<HTMLCanvasElement>(null); // Draw the PDF page into this element
    const [size, setSize] = useState({ width: 0, height: 0 }); 

    useEffect(() => {
        // Observe the container for size changes and update the size state accordingly
        const element = container.current;

        if (!element) {
            return;
        }

        // Create a ResizeObserver to track changes in the container's size
        const observer = new ResizeObserver(([entry]) => {
            const { width, height } = entry.contentRect;

            setSize({ width, height }); 
        });

        observer.observe(element);
        // Stop listening when this preview unmounts
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        // get the canvas and context for drawing
        const surface = canvas.current; 

        if (!surface || !size.width || !size.height) {
            return;
        }

        // Get the 2D drawing context from the canvas
        const context = surface.getContext('2d'); 

        if (!context) {
            return; // Skip drawing if 2D rendering is unavailable
        }

        // Calculate the width to fit the whole page inside the box while maintaining aspect ratio
        const width = Math.min(size.width, size.height * aspect);

        // A newer slide may be requested while getPage is pending, so we need to track if the current render is obsolete
        let obsolete = false; 
        let task: RenderTask | undefined;

        // Draw the slide on the canvas
        async function draw(target: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
            // Get the page from the PDF document
            const page = await doc.getPage(index + 1);

            if (obsolete) {
                return; // Never paint an old page onto the new slide
            }

            // Measure the unscaled page and calculate the scale to keep text sharp
            const natural = page.getViewport({ scale: 1 });
            const scale = (width * (window.devicePixelRatio || 1)) / natural.width;
            const viewport = page.getViewport({ scale });

            // Set the canvas dimensions and style to match the calculated viewport
            target.width = Math.floor(viewport.width); // horizontal backing pixels
            target.height = Math.floor(viewport.height); // vertical backing pixels

            // Set the canvas style to maintain the intended layout width and preserve page proportions
            target.style.width = width + 'px'; // 
            target.style.height = width / aspect + 'px';

            // start drawing
            task = page.render({ canvasContext: ctx, viewport });
            // await the render task to complete and see if there are any errors during rendering
            await task.promise;
        }

        // Start the drawing process and handle any errors that may occur during rendering
        void draw(surface, context).catch((error) => {
            if (!obsolete) {
                console.error('Could not render slide', index + 1, error); // Ignore expected cancellations
            }
        });

        return () => {
            obsolete = true; // Invalidate any pending page lookup
            task?.cancel(); // Stop active drawing before reusing the canvas
        };
    }, [doc, index, aspect, size]); // Redraw when the page or available space changes

    return (
        <div className="pv" ref={container}>
            {/* the canvas */}
            <canvas ref={canvas} aria-label={`Slide ${index + 1}`} />
        </div>
    );
}
