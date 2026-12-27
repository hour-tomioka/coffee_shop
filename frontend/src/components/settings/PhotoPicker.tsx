import { useRef, useState, type ChangeEvent } from "react";
import { Camera, Trash2 } from "lucide-react";
import type { Staff } from "../../types/staff";
import { getErrorMessage } from "../../utils/getErrorMessage";
import Avatar from "../Avatar";
import { FormMessage } from "./SettingsParts";

const MAX_BYTES = 2 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

interface Props {
  name: string;
  photoUrl: string | null;
  upload: (file: File) => Promise<Staff>;
  remove: () => Promise<Staff>;
  onChanged: (staff: Staff) => void;
}

// The picture is saved as soon as it is picked: no Save button needed
export default function PhotoPicker({
  name,
  photoUrl,
  upload,
  remove,
  onChanged,
}: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");

  async function run(kind: "upload" | "remove", action: () => Promise<Staff>) {
    setBusy(kind);
    setSaved("");
    setError("");
    try {
      onChanged(await action());
      setSaved(kind === "upload" ? "Picture saved." : "Picture removed.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  function handlePick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // so the same file can be picked again
    if (!file) return;

    // Check here first for a quick message. The server checks again.
    if (!TYPES.includes(file.type)) {
      setSaved("");
      setError("Use a JPG, PNG or WebP picture.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setSaved("");
      setError("The picture is too big. Use one under 2 MB.");
      return;
    }
    run("upload", () => upload(file));
  }

  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative">
        {/* The key makes the new picture pop in */}
        <Avatar
          key={photoUrl ?? "none"}
          name={name}
          photoUrl={photoUrl}
          size="xl"
          className={`animate-pop shadow-md ring-4 ring-white ${
            busy ? "opacity-50" : ""
          }`}
        />
        <button
          type="button"
          className="absolute right-0 bottom-0 grid size-10 cursor-pointer place-items-center rounded-full bg-coffee text-white shadow-md ring-4 ring-white transition hover:bg-espresso active:scale-90"
          onClick={() => input.current?.click()}
          disabled={busy !== null}
          aria-label={photoUrl ? "Change picture" : "Add picture"}
          title={photoUrl ? "Change picture" : "Add picture"}
        >
          <Camera size={18} aria-hidden />
        </button>
      </div>

      <div className="grid gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-light flex items-center gap-2"
            onClick={() => input.current?.click()}
            disabled={busy !== null}
          >
            <Camera size={18} aria-hidden />
            {busy === "upload"
              ? "Uploading..."
              : photoUrl
                ? "Change picture"
                : "Add picture"}
          </button>
          {photoUrl && (
            <button
              type="button"
              className="btn-light flex items-center gap-2 hover:bg-danger hover:text-white"
              onClick={() => run("remove", remove)}
              disabled={busy !== null}
            >
              <Trash2 size={18} aria-hidden />
              {busy === "remove" ? "Removing..." : "Remove"}
            </button>
          )}
        </div>
        <span className="text-sm text-espresso/70">
          JPG, PNG or WebP, up to 2 MB. A square picture looks best.
        </span>
        <FormMessage saved={saved} error={error} />
      </div>

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handlePick}
      />
    </div>
  );
}
