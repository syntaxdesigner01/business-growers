/* eslint-disable @next/next/no-css-tags */
/** The marketing design's shared stylesheet (Home, About, Contact, Privacy). Each page adds its own after it. */
export function SiteStyles() {
  return <link rel="stylesheet" href="/assets/css/site.css" precedence="default" />;
}
