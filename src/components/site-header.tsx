import Link from "next/link";
import { navigation, site } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="shell flex min-h-16 flex-wrap items-center justify-between gap-x-6">
        <Link href="/" className="font-display text-2xl font-bold">
          {site.name}
        </Link>
        <nav aria-label="Main">
          <ul className="flex gap-1">
            {navigation.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex min-h-11 items-center px-3 text-muted hover:text-ink"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
