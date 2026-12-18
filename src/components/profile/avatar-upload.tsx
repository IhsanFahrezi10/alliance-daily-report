"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, Loader2, Upload, X, ZoomIn, ZoomOut } from "lucide-react";
import { getCroppedImg, readFileAsDataURL, type CropArea } from "@/lib/crop-image";

type Props = {
  userId: string;
  currentAvatarUrl: string | null;
  userName: string;
};

export default function AvatarUpload({ userId, currentAvatarUrl, userName }: Props) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<CropArea | null>(null);
  const [uploading, setUploading] = useState(false);

  const initial = userName?.charAt(0)?.toUpperCase() || "U";

  const onCropComplete = useCallback((_: any, croppedPixels: CropArea) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("File harus berupa gambar");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran file maks 5MB");
      return;
    }

    const dataUrl = await readFileAsDataURL(file);
    setImageSrc(dataUrl);
    setOpen(true);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleClose = () => {
    setOpen(false);
    setImageSrc(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
  };

  const handleUpload = async () => {
    if (!imageSrc || !croppedAreaPixels) return;

    setUploading(true);
    try {
      const blob = await getCroppedImg(imageSrc, croppedAreaPixels, 400);

      const filename = `${userId}/avatar-${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage.from("avatars").upload(filename, blob, {
        contentType: "image/jpeg",
        upsert: true,
      });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(filename);
      const avatarUrl = urlData.publicUrl;

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: avatarUrl })
        .eq("id", userId);

      if (updateError) throw updateError;

      toast.success("Foto profil berhasil diupdate!");
      handleClose();
      router.refresh();
    } catch (err: any) {
      console.error(err);
      toast.error("Gagal upload: " + (err.message || "Unknown error"));
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <div className="flex flex-col items-center gap-3">
        {/* Avatar preview */}
        <div className="relative group">
          <div className="w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden bg-brand-primary text-white flex items-center justify-center text-3xl md:text-4xl font-semibold ring-4 ring-brand-primary/15 shadow-sm">
            {currentAvatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={currentAvatarUrl} alt={userName} className="w-full h-full object-cover" />
            ) : (
              initial
            )}
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Ubah foto profil"
            className="absolute inset-0 rounded-full bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
          >
            <Camera size={22} />
          </button>

          {/* Touch-friendly camera badge */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Pilih foto profil"
            className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-brand-primary text-white ring-2 ring-paper flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
          >
            <Camera size={14} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-ink/80 bg-ink/[0.04] hover:bg-ink/[0.08] border border-ink/10 transition-colors"
        >
          <Upload size={12} className="text-brand-primary" />
          <span>{currentAvatarUrl ? "Ganti foto" : "Upload foto"}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {/* Crop dialog */}
      {open && imageSrc && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !uploading) handleClose();
          }}
        >
          <div className="liquid-popover rounded-xl overflow-hidden max-w-md w-full">
            {/* Header */}
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-ink/10">
              <div>
                <p className="text-sm sm:text-base font-semibold text-ink">Atur foto profil</p>
                <p className="text-xs text-ink-muted mt-0.5">Geser & zoom untuk menyesuaikan</p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                disabled={uploading}
                aria-label="Tutup dialog"
                className="w-8 h-8 rounded-full flex items-center justify-center text-ink/60 hover:text-ink hover:bg-ink/[0.06] transition-colors disabled:opacity-50"
              >
                <X size={16} />
              </button>
            </div>

            {/* Cropper */}
            <div className="relative w-full h-[300px] sm:h-[340px] bg-[#0a0c12]">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
              />
            </div>

            {/* Zoom slider */}
            <div className="px-5 sm:px-6 py-4 space-y-2 border-t border-ink/10">
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>Zoom</span>
                <span className="tabular-nums font-medium text-ink">{zoom.toFixed(1)}×</span>
              </div>
              <div className="flex items-center gap-3">
                <ZoomOut size={15} className="text-ink/45 shrink-0" />
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  aria-label="Zoom foto"
                  className="w-full accent-brand-primary cursor-pointer"
                />
                <ZoomIn size={15} className="text-ink/45 shrink-0" />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2.5 px-5 sm:px-6 pb-5 pt-1">
              <button
                type="button"
                onClick={handleClose}
                disabled={uploading}
                className="flex-1 py-2.5 px-4 rounded-full text-sm font-medium text-ink/75 bg-ink/[0.05] hover:bg-ink/[0.09] transition-colors disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleUpload}
                disabled={uploading}
                className="liquid-btn-primary flex-1 py-2.5 px-4 rounded-full text-sm font-medium disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {uploading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <Upload size={14} />
                    <span>Simpan</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}