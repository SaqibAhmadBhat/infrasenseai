import { registerHooks } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    let candidate = specifier;
    if (candidate.startsWith("@/")) {
      candidate = path.join(ROOT, candidate.slice(2));
    } else if (
      (candidate.startsWith("./") || candidate.startsWith("../")) &&
      context.parentURL
    ) {
      const parentDir = path.dirname(new URL(context.parentURL).pathname);
      candidate = path.resolve(parentDir, candidate);
    } else {
      return nextResolve(specifier, context);
    }

    for (const ext of ["", ".ts", ".tsx", ".mjs", ".js", ".json"]) {
      const full = candidate + ext;
      if (fs.existsSync(full) && fs.statSync(full).isFile()) {
        return { shortCircuit: true, url: pathToFileURL(full).href };
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith(".json")) {
      const filePath = new URL(url).pathname;
      const jsonText = fs.readFileSync(filePath, "utf8");
      return {
        shortCircuit: true,
        format: "module",
        source: `export default ${jsonText};`,
      };
    }
    return nextLoad(url, context);
  },
});
