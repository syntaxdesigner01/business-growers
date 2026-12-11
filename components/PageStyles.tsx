/** A page's own stylesheet. Pages are reached by full page loads, so one never leaks into another. */
export function PageStyles({ view }: { view: string }) {
  return <link rel="stylesheet" href={`/assets/css/pages/${view}.css`} precedence="default" />;
}
