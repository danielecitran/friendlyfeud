// Local dev entry: force Next.js dev mode (HMR, no build required).
process.env.NODE_ENV = "development";
// Custom server + Turbopack can fail to resolve internal Next devtools modules on Windows.
delete process.env.TURBOPACK;
require("./server.js");
