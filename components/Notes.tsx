export function Attribution() {
  return (
    <p className="text-xs text-neutral-500">
      Data by{" "}
      <a className="underline" href="https://www.coingecko.com" target="_blank" rel="noreferrer">
        Coingecko API
      </a>
    </p>
  );
}

export function LegalNote() {
  return (
    <p className="text-xs text-neutral-500">
      The risk score is this app&apos;s own heuristic, not a Coingecko field. Nothing here is
      financial advice.
    </p>
  );
}
