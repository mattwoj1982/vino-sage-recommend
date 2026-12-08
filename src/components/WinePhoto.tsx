import { useEffect, useState } from "react";
import { getSharedSignedPhotoUrl, getSignedPhotoUrl } from "@/lib/winePhoto";

interface WinePhotoProps {
  photoUrl: string | null | undefined;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
  shareToken?: string;
  wineId?: string;
}

export const WinePhoto = ({ photoUrl, alt, className, fallback, shareToken, wineId }: WinePhotoProps) => {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!photoUrl) { setSrc(null); return; }
    const request = shareToken && wineId
      ? getSharedSignedPhotoUrl(shareToken, wineId)
      : getSignedPhotoUrl(photoUrl);
    request.then(url => {
      if (active) setSrc(url);
    });
    return () => { active = false; };
  }, [photoUrl, shareToken, wineId]);

  if (!photoUrl || !src) return <>{fallback ?? null}</>;
  return <img src={src} alt={alt} className={className} />;
};
