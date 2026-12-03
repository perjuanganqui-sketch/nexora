"use client";

import Image from "next/image";
import { useState } from "react";
import { Blocks } from "lucide-react";

export function ProviderLogo({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(!src);
  return (
    <span aria-label={`${name} logo`} className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-700 bg-slate-950 p-2">
      {failed || !src ? (
        <Blocks size={20} aria-hidden="true" className="text-slate-500" />
      ) : (
        <Image src={src} alt="" width={28} height={28} unoptimized onError={() => setFailed(true)} className="h-7 w-7 object-contain" />
      )}
    </span>
  );
}
