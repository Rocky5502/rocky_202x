import { HashRouter } from "react-router-dom";
import PortfolioSite from "@/components/PortfolioSite";

/**
 * Hash-based routes are intentional: GitHub Pages does not rewrite
 * /publications or /service to index.html for a client-side router.
 * /rocky_202x/#/publications works for direct links and refreshes.
 */
export default function App() {
  // Preserve immediate hash navigation for this static, synchronous portfolio.
  // Router v7 otherwise defers route commits, exposing stale page content.
  return <HashRouter useTransitions={false}><PortfolioSite /></HashRouter>;
}
