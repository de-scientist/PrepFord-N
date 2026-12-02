import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";

const emptyServerOnlyUrl = pathToFileURL(
  path.resolve(process.cwd(), "node_modules/server-only/empty.js")
).href;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") {
      return {
        shortCircuit: true,
        url: emptyServerOnlyUrl,
      };
    }
    return nextResolve(specifier, context);
  },
});
