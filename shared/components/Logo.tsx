import Link from "next/link";

interface LogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: "text-[15px]",
  md: "text-[18px]",
  lg: "text-[22px]",
};

export function Logo({ href = "/", size = "md", className = "" }: LogoProps) {
  const text = (
    <span className={`flex items-baseline gap-px ${sizes[size]} ${className}`}>
      <span
        className="font-extrabold tracking-tight leading-none"
        style={{ fontFamily: "var(--font-logo)", color: "var(--accent-text)" }}
      >
        draw
      </span>
      <span
        className="font-bold tracking-tight leading-none"
        style={{ fontFamily: "var(--font-logo)", color: "var(--text-muted)" }}
      >
        CAD
      </span>
    </span>
  );

  if (!href) return text;
  return (
    <Link href={href} className="no-underline">
      {text}
    </Link>
  );
}
