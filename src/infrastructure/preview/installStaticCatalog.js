import examples from "./examples.json";
import quoteConfiguration from "./quoteConfiguration.json";
import { createStaticCatalog } from "./staticCatalog.js";

const files = import.meta.glob("./media/*.{webp,mp4}", { eager: true, query: "?url", import: "default" });

/** Sustituye en la pasarela las consultas publicas; lo que necesita servidor sigue igual. */
export function installStaticCatalog(gateway) {
  const resolveFromServer = gateway.resolveMediaUrl.bind(gateway);
  Object.assign(gateway, createStaticCatalog({ ...examples, quoteConfiguration }), {
    resolveMediaUrl: (name) => files[`./media/${name}`] || resolveFromServer(name),
  });
}
