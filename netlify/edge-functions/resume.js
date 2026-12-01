// Serves the resume under a file name that always carries the current month and year
// (New York time), e.g. /resume/Cameron_Addis_Resume_December_2026.pdf.
//   /resume            -> view       /resume?download -> save
// Older dated links and the site's first resume URL move to the current name.
// To update the resume, replace public/files/resume.pdf.
export const currentName = (now = new Date()) => {
  const part = (o) => new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", ...o }).format(now);
  return `Cameron_Addis_Resume_${part({ month: "long" })}_${part({ year: "numeric" })}.pdf`;
};

export default async (request) => {
  const url = new URL(request.url);
  const name = currentName();
  const path = `/resume/${name}`;
  if (url.pathname !== path) {
    return new Response(null, { status: 302, headers: { Location: path + url.search, "Cache-Control": "no-store" } });
  }
  const file = await fetch(new URL("/files/resume.pdf", url));
  if (!file.ok) return new Response("Resume unavailable", { status: 502 });
  const kind = url.searchParams.has("download") ? "attachment" : "inline";
  return new Response(request.method === "HEAD" ? null : file.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${kind}; filename="${name}"`,
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    },
  });
};

export const config = { path: ["/resume", "/resume/*", "/cameron-addis-resume.pdf"], onError: "bypass" };
