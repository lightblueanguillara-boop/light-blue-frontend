// Disegna le pagine pubbliche come testo HTML (usato da server.js, compilato da scripts/build-ssr.js).
import { renderToString } from "react-dom/server";
import { Routes, Route, StaticRouter } from "react-router";
import { setPreload } from "./lib/preload";
import { isPrivatePath, PUBLIC_PATHS, seoFor, SITE_URL } from "./lib/seo";
import Home from "./pages/Home";
import Booking from "./pages/Booking";
import WhatToSee from "./pages/WhatToSee";
import GettingHere from "./pages/GettingHere";
import Privacy from "./pages/legal/Privacy";
import Cookie from "./pages/legal/Cookie";
import Conditions from "./pages/legal/Conditions";
import NotFound from "./pages/NotFound";

export { isPrivatePath, PUBLIC_PATHS, seoFor, SITE_URL };

const PAGES = { "/": Home, "/book": Booking, "/cosa-vedere": WhatToSee, "/come-arrivare": GettingHere,
    "/privacy": Privacy, "/cookie": Cookie, "/condizioni": Conditions };

export function render(path, data) {
    setPreload(data);
    const Page = PAGES[path] || NotFound;
    return renderToString(
        <div className="App"><StaticRouter location={path}><Routes><Route path="*" element={<Page />} /></Routes></StaticRouter></div>
    );
}
