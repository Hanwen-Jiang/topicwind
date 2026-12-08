import { fileURLToPath, URL } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

function cssInlineHtmlPlugin(): Plugin {
  return {
    name: "topicwind-css-inline",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        const scriptRe = /\s*<script\s+type="module"[^>]*src="\/assets\/index-[^"]+\.js"[^>]*><\/script>/;
        const cssRe = /\s*<link\s+rel="stylesheet"[^>]*href="\/(assets\/index-[^"]+\.css)"[^>]*\/?>/;
        const scriptMatch = html.match(scriptRe);
        const cssMatch = html.match(cssRe);
        if (!cssMatch) return html;
        const cssAsset = ctx.bundle?.[cssMatch[1]];
        const inlineTag =
          cssAsset && cssAsset.type === "asset"
            ? `\n    <style id="tw-critical-css">${
                typeof cssAsset.source === "string"
                  ? cssAsset.source
                  : new TextDecoder().decode(cssAsset.source)
              }</style>`
            : cssMatch[0];
        const withoutCss = html.replace(cssMatch[0], "");
        if (scriptMatch) {
          return withoutCss.replace(scriptMatch[0], `${inlineTag}${scriptMatch[0]}`);
        }
        return withoutCss.replace("</head>", `${inlineTag}\n  </head>`);
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), cssInlineHtmlPlugin()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5178,
    strictPort: true,
  },
});

