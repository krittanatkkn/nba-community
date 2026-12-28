import Link from "next/link";
import { Suspense } from "react";
import { AccountLink, AccountLinkView } from "./account-link";
import { navigation, site } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="shell flex min-h-16 flex-wrap items-center justify-between gap-x-6">
        <Link href="/" className="font-display text-2xl font-bold">
          {site.name}
        </Link>
        <nav aria-label="Main">
          <ul className="-mx-2 flex sm:mx-0 sm:gap-1">
            {navigation.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex min-h-11 items-center px-2 text-muted sm:px-3 hover:text-ink"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Suspense fallback={<AccountLinkView signedIn={false} />}>
                <AccountLink />
              </Suspense>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
