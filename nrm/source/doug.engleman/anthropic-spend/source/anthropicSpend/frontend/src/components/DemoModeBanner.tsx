export function DemoModeBanner() {
  return (
    <div className="bg-amber-50 border-b-2 border-accent px-6 py-2 flex items-center gap-2">
      <span className="material-icons text-accent text-sm">science</span>
      <span className="text-sm font-medium text-accent">Demo Mode</span>
      <span className="text-sm text-body-text/70">— Using synthetic data. No API calls are made to Anthropic.</span>
    </div>
  );
}
