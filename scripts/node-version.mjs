// Runs before every script that executes a .ts file directly. Node strips TypeScript types
// itself from 22.6 on; before that the loader sees an extension it has no idea about and dies
// with "Unknown file extension .ts", which says nothing about the real problem.
//
// Wired as a `pre<script>` hook in package.json, so it runs on its own. It is .mjs on purpose:
// it has to run on the very version it is complaining about.
const [major, minor] = process.versions.node.split(".").map(Number);
const enough = major > 22 || (major === 22 && minor >= 6);

if (!enough) {
  const want = (await import("node:fs")).readFileSync(new URL("../.nvmrc", import.meta.url), "utf8").trim();
  console.error(`
This script is TypeScript, and Node ${process.versions.node} cannot run it — stripping types
needs Node 22.6 or newer. This project is built on Node ${want} (.nvmrc).

  nvm use ${want}          # then run the command again

If "nvm" is not found, load it first:

  source ~/.nvm/nvm.sh && nvm use ${want}
`);
  process.exit(1);
}
