import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="LifeFlow AI home">
      <span className="brand-dot" aria-hidden="true" />
      <span>
        LifeFlow<span className="brand-ai">AI</span>
      </span>
    </Link>
  );
}
