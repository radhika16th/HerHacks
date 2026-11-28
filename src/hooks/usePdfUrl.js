import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

/** A signed URL for the deck PDF, refreshed before it expires. */
export function usePdfUrl(fileUri) {
  const [url, setUrl] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!fileUri) return undefined;
    let alive = true;

    const load = async () => {
      try {
        const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
          file_uri: fileUri,
          expires_in: 3600,
        });
        if (alive) setUrl(signed_url);
      } catch (err) {
        if (alive) setError(err?.message ?? "Couldn't open the PDF");
      }
    };

    load();
    const timer = setInterval(load, 50 * 60 * 1000);

    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [fileUri]);

  return { url, error };
}