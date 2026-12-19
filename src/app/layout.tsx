import "./globals.css";
export const metadata = {
  title: "Escape Protocol — Brodante",
  description:
    "Think Together. Escape Together. A cooperative first-person escape game by Brodante.",
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
