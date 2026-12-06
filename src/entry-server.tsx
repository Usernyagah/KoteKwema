import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { AppShell, AppRoutes } from "./App";
import { HeadData, InitialSiteData, SSRProvider } from "./context/SSRContext";

export interface RenderResult {
  html: string;
  head: HeadData;
}

export function render(url: string, initialData?: InitialSiteData): RenderResult {
  const headCollector: HeadData = {
    structuredData: [],
  };

  const html = renderToString(
    <SSRProvider headCollector={headCollector} initialData={initialData}>
      <AppShell>
        <StaticRouter location={url}>
          <AppRoutes />
        </StaticRouter>
      </AppShell>
    </SSRProvider>
  );

  return { html, head: headCollector };
}
