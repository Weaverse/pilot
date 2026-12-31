import inlineCss from "~/styles/app.css?inline";
import cssUrl from "~/styles/app.css?url";

const STYLE_ID = "app-css";

/**
 * Only the server bundle carries the CSS text. The browser reads back the tag
 * the server printed, so the CSS is not shipped again in JavaScript, and it
 * survives React rendering the whole document again.
 */
const APP_CSS = import.meta.env.SSR
  ? inlineCss
  : (document.getElementById(STYLE_ID)?.textContent ?? "");

/**
 * The theme stylesheet, printed into the document so the first paint does not
 * wait for a separate file. Development keeps the file, which Vite updates in
 * place when a style changes.
 */
export function AppStyles() {
  if (import.meta.env.DEV) {
    return <link rel="stylesheet" href={cssUrl} />;
  }
  return (
    <style
      id={STYLE_ID}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: APP_CSS }}
    />
  );
}
