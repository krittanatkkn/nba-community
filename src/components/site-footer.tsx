import { site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="shell py-8 text-sm text-muted">
        <p>{site.disclaimer}.</p>
        <p className="mt-1">No ads, payments, betting or prizes.</p>
      </div>
    </footer>
  );
}
