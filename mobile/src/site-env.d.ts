// Some shared website files mention Vite's import.meta.env in code the app never runs.
interface ImportMeta {
  readonly env: Record<string, string | undefined>;
}
