import {useEffect,useState} from "react";
import type {Club} from "@/lib/game/clubs";
import {getDataPackLogo} from "@/lib/game/datapack";

export function Crest({ club, size = 44 }: { club: Club; size?: number }) {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setLogoUrl(null);
    getDataPackLogo(club.id).then((blob) => {
      if (!active || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setLogoUrl(objectUrl);
    }).catch(() => {});
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [club.id]);
  return (
    <span className="g-crest" style={{ ["--c1" as string]: club.color, ["--c2" as string]: club.color2, width: size, height: size, fontSize: size * 0.3, overflow: "hidden", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      {logoUrl ? <img src={logoUrl} alt={`Escudo do ${club.name}`} style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : club.short}
    </span>
  );
}

