const fs = require("node:fs");
const path = require("node:path");

const root = process.cwd();
const staticSrc = path.join(root, ".next", "static");
const staticDst = path.join(root, ".next", "standalone", ".next", "static");
const publicSrc = path.join(root, "public");
const publicDst = path.join(root, ".next", "standalone", "public");

if (fs.existsSync(staticSrc)) {
  fs.cpSync(staticSrc, staticDst, { recursive: true });
}
if (fs.existsSync(publicSrc)) {
  fs.cpSync(publicSrc, publicDst, { recursive: true });
}

process.env.HOSTNAME = "127.0.0.1";
process.env.PORT = process.env.PORT || "3001";
process.env.ENABLE_STYLEGUIDE = process.env.ENABLE_STYLEGUIDE || "1";

require("dotenv").config();
const e2eOrigin = `http://127.0.0.1:${process.env.PORT}`;
process.env.BETTER_AUTH_URL = e2eOrigin;
process.env.NEXT_PUBLIC_APP_URL = e2eOrigin;
require(path.join(root, ".next", "standalone", "server.js"));
