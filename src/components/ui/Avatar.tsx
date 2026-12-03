"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Camera } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

/**
 * Avatar — the profile picture, and the initials fallback that keeps every
 * surface honest when there isn't one.
 *
 * The rules it keeps:
 *   - initials come from the name (or the email's local part), never a generic
 *     silhouette: a person is not a placeholder icon
 *   - the colour is derived from the identity, so the same person always gets
 *     the same one — recognisable without a photo
 *   - the ring is the app's accent, so a signed-in surface reads as "yours"
 *   - uploading is explicit: a button, a picker, a progress line, a failure
 *     that says what to do next — no silent drop
 *   - the file never leaves the browser unvalidated: type and size are checked
 *     client-side, and the server route re-checks before it stores anything
 */

const SIZES = { xs: 24, sm: 32, md: 48, lg: 96, xl: 128 } as const;
export type AvatarSize = keyof typeof SIZES;

/** A stable hue from the identity — the same person, the same colour. */
function hueOf(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 360;
  return hash;
}

function initialsOf(name: string | null | undefined, email: string | null | undefined): string {
  const source = name?.trim() || email?.split("@")[0] || "";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return source.slice(0, 2).toUpperCase() || "??";
}

export interface AvatarProps {
  /** The stored URL, or null for the initials fallback. */
  src?: string | null;
  name?: string | null;
  email?: string | null;
  size?: AvatarSize;
  /** Renders the camera affordance that opens the file picker. */
  editable?: boolean;
  className?: string;
}

export default function Avatar({ src, name, email, size = "md", editable = false, className = "" }: AvatarProps) {
  const px = SIZES[size];
  const initials = useMemo(() => initialsOf(name, email), [name, email]);
  const hue = useMemo(() => hueOf(email ?? name ?? "gnostiri"), [email, name]);
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ url, setUrl ] = useState(src ?? null);

  // The parent may swap the stored URL after a save; follow it.
  useEffect(() => setUrl(src ?? null), [src]);

  async function upload(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("That file is not an image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Images must be under 5 MB.");
      return;
    }
    setUploading(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Sign in to change your picture.");
      const path = `${user.id}/avatar-${Date.now()}.${file.name.split(".").pop() ?? "png"}`;
      const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      const res = await fetch("/api/profile/avatar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ avatarUrl: data.publicUrl }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Could not save that picture.");
      setUrl(data.publicUrl);
      // Mirror into the auth metadata so every signed-in surface — the menu, the
      // bottom tab bar — sees the picture without a new endpoint or a reload.
      // AuthContext listens for auth-state changes, so this re-renders the shell.
      await supabase.auth.updateUser({ data: { avatar_url: data.publicUrl } });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <span className={`relative inline-flex shrink-0 ${className}`} style={{ width: px, height: px }}>
      {url ? (
        <Image
          src={url}
          alt={name ? `${name}'s profile picture` : "Your profile picture"}
          width={px}
          height={px}
          className="h-full w-full rounded-full border-2 border-primary/40 object-cover"
        />
      ) : (
        <span
          aria-hidden
          className="flex h-full w-full items-center justify-center rounded-full border-2 border-primary/40 font-serif font-bold text-on-primary"
          style={{
            background: `linear-gradient(135deg, hsl(${hue} 62% 42%), hsl(${(hue + 40) % 360} 62% 30%))`,
            fontSize: Math.max(10, Math.round(px * 0.36)),
          }}
        >
          {initials}
        </span>
      )}

      {editable && (
        <>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            aria-label="Change your profile picture"
            className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border border-line bg-surface text-electric-text shadow-lg transition-colors hover:border-primary/50 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Camera className="h-3.5 w-3.5" aria-hidden />
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
              e.target.value = "";
            }}
          />
        </>
      )}

      {uploading && (
        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-bg/70 text-[9px] font-semibold text-electric-text">
          …
        </span>
      )}
      {error && (
        <span role="status" className="absolute left-1/2 top-full z-10 mt-1 w-40 -translate-x-1/2 rounded-lg border border-rose-500/40 bg-surface px-2 py-1 text-[10px] text-rose-200">
          {error}
        </span>
      )}
    </span>
  );
}