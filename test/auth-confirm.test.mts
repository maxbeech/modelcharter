import { readFileSync } from "node:fs";
import { safeNext, confirmedPath, confirmUrl, publicOrigin } from "../lib/auth-confirm.ts";
import { eq, ok, done } from "./_assert.mts";

eq(safeNext("/dashboard"), "/dashboard", "relative paths pass");
eq(safeNext("//evil.com"), null, "protocol-relative is refused");
eq(safeNext("https://evil.com"), null, "absolute URLs are refused");
eq(safeNext("/\\evil.com"), null, "backslash tricks are refused");
eq(safeNext(null), null, "missing next is null");
eq(confirmedPath(null), "/dashboard?joined=sign_up", "default lands on the dashboard flagged as sign_up");
eq(confirmedPath("//x.com"), "/dashboard?joined=sign_up", "unsafe next falls back");
eq(publicOrigin(new Headers({ "x-forwarded-host": "evil.com" }), "https://0.0.0.0:3000"), "https://www.modelcharter.com", "internal host and forged forwarded host both resolve to the canonical origin");
eq(publicOrigin(new Headers(), "http://localhost:3000"), "http://localhost:3000", "local dev keeps its own origin");
eq(confirmUrl(), "https://www.modelcharter.com/auth/confirm", "confirm URL is on the canonical site");

ok(readFileSync("lib/auth.ts", "utf8").includes("emailRedirectTo: confirmUrl()"), "signUp sets emailRedirectTo");
ok(readFileSync("proxy.ts", "utf8").includes("CONFIRM_PATH"), "proxy forwards stray homepage codes");
done("auth-confirm");
