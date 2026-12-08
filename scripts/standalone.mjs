import { build } from "vite";
import { writeFile } from "node:fs/promises";
// A single HTML document can be carried to a laptop and opened with Wi-Fi off.
const bundle = await build({
  configFile: false,
  base: "./",
  logLevel: "error",
  define: { "import.meta.env.VITE_LIVE_COPILOT": "false" },
  build: {
    write: false,
    assetsInlineLimit: Infinity,
    cssCodeSplit: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const output = (Array.isArray(bundle) ? bundle[0] : bundle).output;
const js = output
  .find((v) => v.type === "chunk")
  .code.replaceAll("</script", "<\\/script");
const css = output.find((v) => v.fileName.endsWith(".css")).source;
const html = String(output.find((v) => v.fileName === "index.html").source)
  .replace(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/, "")
  .replace(/<link rel="stylesheet"[^>]*>/, "")
  .replace("</head>", () => "<style>" + css + "</style></head>")
  .replace("</body>", () => '<script type="module">' + js + "</script></body>");
await writeFile("dist/Turnaround Command Center.html", html);
