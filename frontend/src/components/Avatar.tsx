import { useState } from "react";

const sizes = {
  sm: "size-9 text-xs",
  md: "size-10 text-sm",
  lg: "size-11 text-sm",
  xl: "size-28 text-3xl",
};

interface Props {
  name: string | undefined;
  photoUrl: string | null | undefined;
  size?: keyof typeof sizes;
  className?: string;
}

// A round profile picture, or the person's initials when there is none
export default function Avatar({
  name,
  photoUrl,
  size = "md",
  className = "",
}: Props) {
  // If the picture cannot load, show the initials instead
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const showPhoto = photoUrl && photoUrl !== brokenUrl;

  const initials = (name ?? "?")
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-cream font-bold text-espresso ${sizes[size]} ${className}`}
      aria-hidden
    >
      {showPhoto ? (
        <img
          src={photoUrl}
          alt=""
          className="size-full object-cover"
          onError={() => setBrokenUrl(photoUrl)}
        />
      ) : (
        initials
      )}
    </span>
  );
}
