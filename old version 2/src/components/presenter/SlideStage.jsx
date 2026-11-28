export default function SlideStage({ url, page, className = "", placeholder = "Loading slide…" }) {
  const src = url ? `${url}#page=${page}&view=Fit&toolbar=0&navpanes=0&scrollbar=0&statusbar=0&messages=0` : null;

  return (
    <div
      className={`relative overflow-hidden rounded-lg border border-white/10 bg-[#0b1220] ${className}`}
    >
      {src ? (
        <iframe key={page} title={`Slide ${page}`} src={src} className="h-full w-full border-0 bg-white" />
      ) : (
        <div className="flex h-full w-full items-center justify-center px-4 text-center text-xs text-white/40">
          {placeholder}
        </div>
      )}
    </div>
  );
}