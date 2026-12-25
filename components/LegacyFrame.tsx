type LegacyFrameProps = {
  section?: string;
  document?: "index.html" | "disclaimer.html" | "terms.html" | "privacy.html";
};

export function LegacyFrame({
  section,
  document = "index.html",
}: LegacyFrameProps) {
  const hash = section ? `#${encodeURIComponent(section)}` : "";

  return (
    <iframe
      className="legacy-frame"
      loading="eager"
      src={`/legacy/${document}${hash}`}
      title="SoloxEmpire dashboard"
    />
  );
}
