export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-bold">Seite nicht gefunden</h1>
      <a href="/" className="text-sm underline underline-offset-2">
        Zur Startseite
      </a>
    </main>
  );
}
