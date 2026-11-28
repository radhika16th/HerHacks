import { useRef, useState, type DragEvent } from 'react';
import { loadSample, openFile, useViewer } from './store';

export function Upload() {
    const { loading, error } = useViewer();
    const input = useRef<HTMLInputElement>(null); // hidden file input opened by the Choose PDF button
    const [dragging, setDragging] = useState(false);

    // Both the file picker and the drop zone use this to open a deck
    function pick(file?: File) {
        if (file && !loading) {
            void openFile(file);
        }
    }

    function handleDrop(event: DragEvent<HTMLDivElement>) {
        event.preventDefault(); // keep the browser from opening the PDF in this tab
        setDragging(false);
        pick(event.dataTransfer.files[0]); // open the first file if several were dropped
    }

    return (
        <main className="upload">
            <h1>Present your slides hands-free.</h1>

            {/* Highlight the drop zone while a file is dragged over it */}
            <div
                className={dragging ? 'drop over' : 'drop'}
                aria-busy={loading}
                onDragOver={(event) => {
                    event.preventDefault(); // allow this element to receive the drop
                    setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
            >
                {/* Show progress while the PDF opens */}
                {loading ? (
                    <>
                        <div className="spinner" />
                        <p className="drop-title" role="status">
                            Opening your deck…
                        </p>
                    </>
                ) : (
                    <>
                        <p className="drop-title">Drag and drop a PDF here</p>

                        <button className="primary" onClick={() => input.current?.click()}>
                            Choose PDF
                        </button>

                        <p className="hint">
                            Export your PowerPoint, Google Slides, or Canva deck as a PDF.
                        </p>
                    </>
                )}

                <input
                    ref={input}
                    type="file"
                    hidden
                    accept="application/pdf,.pdf"
                    onChange={(event) => {
                        pick(event.currentTarget.files?.[0]);
                        event.currentTarget.value = ''; // allow the same PDF to be selected again
                    }}
                />
            </div>

            {/* Show the error from the store if the deck could not be opened */}
            {error && (
                <p role="alert" className="error">
                    {error}
                </p>
            )}

            <button className="secondary" disabled={loading} onClick={loadSample}>
                Try a sample deck
            </button>
        </main>
    );
}
