import { useEffect, useRef, useState } from "react";
import { ImagePlus, Mic, Square, Paperclip, X } from "lucide-react";
import { z } from "zod";
const media = z.object({
  mime: z.enum(["image/webp", "audio/ogg", "audio/mp4", "audio/webm"]),
  data: z
    .string()
    .max(800000)
    .regex(/^[a-z0-9+/]+={0,2}$/i),
});
export type Media = z.infer<typeof media>;
async function encode(blob: Blob) {
  if (blob.size > 600000 || blob.size < 24) throw Error();
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(blob);
  });
  return media.parse({ mime: blob.type.split(";")[0], data });
}
async function image(file: File) {
  if (file.size > 8000000 || !["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw Error();
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 32000000) throw Error();
    const canvas = document.createElement("canvas");
    for (const size of [1400, 900, 600]) {
      const ratio = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.78));
      if (blob && blob.size <= 600000) return encode(blob);
    }
    throw Error();
  } finally {
    bitmap.close();
  }
}
export function Preview({ file, ar }: { file: Media; ar: boolean }) {
  const url = "data:" + file.mime + ";base64," + file.data;
  return file.mime === "image/webp" ? (
    <img
      className="max-h-48 max-w-full rounded-xl object-contain"
      alt={ar ? "صورة مرفقة" : "Attached photo"}
      src={url}
    />
  ) : (
    <audio
      className="w-full min-w-0 max-w-full"
      src={url}
      controls
      preload="metadata"
      aria-label={ar ? "رسالة صوتية" : "Voice note"}
    />
  );
}
export function Attachment({
  load,
  ar,
  mime,
}: {
  load: () => Promise<unknown>;
  ar: boolean;
  mime: string;
}) {
  const [file, set] = useState<Media>(),
    [busy, lock] = useState(false),
    [failed, fail] = useState(false);
  if (file) return <Preview ar={ar} file={file} />;
  return (
    <button
      type="button"
      className="flex min-h-11 items-center gap-2 underline"
      disabled={busy}
      onClick={async () => {
        lock(true);
        try {
          set(media.parse(await load()));
        } catch {
          fail(true);
        } finally {
          lock(false);
        }
      }}
    >
      <Paperclip size={15} />
      {failed
        ? ar
          ? "تعذر التحميل، أعد المحاولة"
          : "Retry download"
        : mime === "image/webp"
          ? ar
            ? "عرض الصورة"
            : "View photo"
          : ar
            ? "تحميل الصوت"
            : "Load audio"}
    </button>
  );
}
export function MediaPicker({
  ar,
  file,
  change,
  disabled,
  onBusy,
}: {
  ar: boolean;
  file: Media | undefined;
  change: (v: Media | undefined) => void;
  disabled: boolean;
  onBusy: (v: boolean) => void;
}) {
  const recorder = useRef<MediaRecorder | null>(null),
    input = useRef<HTMLInputElement>(null),
    alive = useRef(true);
  const [state, status] = useState<"idle" | "busy" | "recording">("idle"),
    [error, fail] = useState("");
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      const r = recorder.current;
      if (r) {
        r.onstop = null;
        if (r.state === "recording") r.stop();
        r.stream.getTracks().forEach((x) => x.stop());
      }
    };
  }, []);
  function finish() {
    if (alive.current) {
      onBusy(false);
      status("idle");
    }
  }
  async function record() {
    fail("");
    status("busy");
    onBusy(true);
    let stream: MediaStream | undefined;
    try {
      const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((m) =>
        MediaRecorder.isTypeSupported(m),
      );
      if (!type) throw Error();
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((x) => x.stop());
        return;
      }
      const r = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 48000 });
      recorder.current = r;
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => {
        r.stream.getTracks().forEach((x) => x.stop());
        if (!alive.current) return;
        status("busy");
        try {
          const v = await encode(new Blob(chunks, { type }));
          if (alive.current) change(v);
        } catch {
          fail(ar ? "تعذر تجهيز الصوت. جرّب تسجيلاً أقصر." : "Try a shorter recording.");
        } finally {
          finish();
        }
      };
      r.start();
      status("recording");
      window.setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 30000);
    } catch {
      stream?.getTracks().forEach((x) => x.stop());
      fail(
        ar
          ? "تعذر التسجيل. راجع إذن الميكروفون ودعم المتصفح."
          : "Check microphone permissions and browser support.",
      );
      finish();
    }
  }
  return (
    <div className="border-t px-3 pt-2">
      {file ? (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1 max-h-28 overflow-auto">
            <Preview file={file} ar={ar} />
          </div>
          <button
            type="button"
            disabled={disabled}
            aria-label={ar ? "حذف المرفق" : "Remove attachment"}
            onClick={() => change(undefined)}
            className="p-3"
          >
            <X size={18} />
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <input
            ref={input}
            type="file"
            hidden
            accept="image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              status("busy");
              onBusy(true);
              fail("");
              try {
                const v = await image(f);
                if (alive.current) change(v);
              } catch {
                fail(
                  ar
                    ? "اختار صورة JPG أو PNG أو WebP حتى ٨ ميجابايت."
                    : "Choose a JPG, PNG or WebP up to 8 MB.",
                );
              } finally {
                finish();
              }
            }}
          />
          <button
            type="button"
            disabled={disabled || state !== "idle"}
            className="flex min-h-11 items-center gap-2 rounded-lg bg-muted px-3"
            onClick={() => input.current?.click()}
          >
            <ImagePlus size={17} />
            {ar ? "صورة" : "Photo"}
          </button>
          {state === "recording" ? (
            <button
              type="button"
              className="flex min-h-11 items-center gap-2 rounded-lg bg-rose-800 px-3 text-white"
              onClick={() => {
                if (recorder.current?.state === "recording") recorder.current.stop();
              }}
            >
              <Square size={15} />
              {ar ? "إيقاف التسجيل" : "Stop recording"}
            </button>
          ) : (
            <button
              type="button"
              disabled={disabled || state !== "idle"}
              className="flex min-h-11 items-center gap-2 rounded-lg bg-muted px-3"
              onClick={() => void record()}
            >
              <Mic size={17} />
              {state === "busy" ? "…" : ar ? "تسجيل · ٣٠ ث" : "Record · 30s"}
            </button>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
