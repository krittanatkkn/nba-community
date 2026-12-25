import Link from "next/link";
import { Notice } from "@/components/notice";

export default function NotFound() {
  return (
    <Notice title="Page not found">
      <p>The link may be old or mistyped.</p>
      <Link href="/" className="button mt-4">
        See the scoreboard
      </Link>
    </Notice>
  );
}
