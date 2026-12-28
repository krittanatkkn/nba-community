import Link from "next/link";
import { site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="shell py-8 text-sm text-muted">
        <p>{site.disclaimer}.</p>
        <p className="mt-1">No ads, payments, betting or prizes.</p>
        <p className="mt-1">
          <Link href="/about" className="link inline-flex min-h-11 items-center">
            About this site
          </Link>
        </p>
      </div>
    </footer>
  );
}
