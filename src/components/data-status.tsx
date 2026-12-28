import { UpdatedAgo } from "./updated-ago";

/** Goes beside every set of scores: how old it is, and whether it is real. */
export function DataStatus({ updatedAt, isSample }: { updatedAt: string | null; isSample: boolean }) {
  return (
    <>
      {updatedAt && (
        <p className="text-sm text-muted">
          <UpdatedAgo iso={updatedAt} />
        </p>
      )}
      {isSample && (
        <p className="w-full border-l-4 border-amber pl-3">
          Sample data. These teams and scores are invented.
        </p>
      )}
    </>
  );
}
