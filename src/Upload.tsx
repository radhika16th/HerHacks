import { useRef, useState, type DragEvent } from 'react'; // Track the file picker and drag highlight.
import { loadSample, openFile, useViewer } from './store'; // Use the same loader for both upload paths.

export function Upload() {
    const { loading, error } = useViewer(); // Read progress and validation feedback.
    const input = useRef<HTMLInputElement>(null); // Let the visible button open the native picker.
    const [dragging, setDragging] = useState(false); // Highlight the drop zone during a drag.

    function pick(file?: File) {
        if (file && !loading) {
            void openFile(file); // Ignore empty selections and duplicate attempts.
        }
    }

    function handleDrop(event: DragEvent<HTMLDivElement>) {
        event.preventDefault(); // Keep the browser from opening the dropped PDF in this tab.
        setDragging(false); // Restore the default border after release.
        pick(event.dataTransfer.files[0]); // The viewer opens one deck at a time.
    }

    return (
        <main className="upload">
            {/* Explain the purpose before asking for a file. */}
            <h1>Present your slides hands-free.</h1>
            {/* Highlight while dragging and expose loading state to assistive technology. */}
            <div
                className={dragging ? 'drop over' : 'drop'}
                aria-busy={loading}
                onDragOver={(event) => {
                    event.preventDefault(); // Allow a drop on this element.
                    setDragging(true); // Show the active drop target.
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
            >
                {loading ? (
                    <>
                        {/* Pair the visual spinner with an announced status message. */}
                        <div className="spinner" />
                        <p className="drop-title" role="status">
                            Opening your deck…
                        </p>
                    </>
                ) : (
                    <>
                        {/* Offer both drag-and-drop and a keyboard-accessible picker. */}
                        <p className="drop-title">Drag and drop a PDF here</p>
                        <button className="primary" onClick={() => input.current?.click()}>
                            Choose PDF
                        </button>
                        {/* Tell users how to prepare decks from other apps. */}
                        <p className="hint">Export your PowerPoint, Google Slides, or Canva deck as a PDF.</p>
                    </>
                )}
                {/* The native input supplies the file and can reopen the same file after an error. */}
                <input
                    ref={input}
                    type="file"
                    hidden
                    accept="application/pdf,.pdf"
                    onChange={(event) => {
                        pick(event.currentTarget.files?.[0]); // Read the selected file before clearing the picker.
                        event.currentTarget.value = ''; // Allow selecting the same filename again.
                    }}
                />
            </div>
            {/* Announce load errors when present. */}
            {error && (
                <p role="alert" className="error">
                    {error}
                </p>
            )}
            {/* Open the bundled demo through the normal PDF-loading path. */}
            <button className="secondary" disabled={loading} onClick={loadSample}>
                Try a sample deck
            </button>
        </main>
    );
}
