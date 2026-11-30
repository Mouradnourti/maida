import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <p className="font-display text-6xl font-semibold text-terracotta">404</p>
        <h1 className="mt-3 font-display text-2xl font-semibold">We couldn’t find that page</h1>
        <p className="mt-2 text-ink-2">If you scanned a table code, please ask a member of staff.</p>
        <Link href="/" className="btn btn-primary mt-6">Back to Dar Safran</Link>
      </div>
    </div>
  );
}
