/**
 * agent-files — Host half.
 *
 * Serves four read/write operations to the Client panel that sits beside the
 * composer's Add files button:
 *
 * - `overview`: the AGENTS.md chain the workspace would load and the skill
 *   roots a new skill can be written to.
 * - `read` / `write`: one UTF-8 file, with a modification version so a save
 *   cannot silently overwrite an edit that happened after the file was opened.
 * - `skill`: create `<root>/<name>/SKILL.md` with the frontmatter the
 *   filesystem skill provider needs.
 *
 * Discovery mirrors the shipped defaults of `@deepseek-ai/dsh-agent-instructions`
 * (candidate names, `.git` project root, user-global roots) and
 * `@deepseek-ai/dsh-skill-filesystem` (skill roots and their rank order).
 * Writes stay inside the workspace, its project root, and the two user homes.
 */
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";

export const name = "agent-files";

/** Base instruction candidates, in the order the loader reads them. */
const BASE_CANDIDATES = ["AGENTS.md", "CLAUDE.md"];
/** Local overlay candidates, read after the base candidates in each directory. */
const LOCAL_CANDIDATES = ["AGENTS.local.md", "CLAUDE.local.md"];
/** The user-global instruction file name in both homes. */
const USER_GLOBAL_FILE = "AGENTS.md";
/** The instruction file of one skill directory bundle. */
const SKILL_FILE = "SKILL.md";
/** Every API route this bundle owns, below the connection's exact prefix. */
const ROUTE = "/agent-files/api";
/** Largest instruction or skill file this panel reads, in bytes. */
const MAX_SOURCE_BYTES = 2 * 1024 * 1024;
/** Largest request body accepted, in bytes. */
const MAX_REQUEST_BYTES = 8 * 1024 * 1024;
/** Largest SKILL.md this panel parses for its name and description, in bytes. */
const MAX_SKILL_BYTES = 65536;
/** The kebab-case name grammar a skill must satisfy. */
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/**
 * The harness configuration home.
 * @param {Record<string, string | undefined>} environment - process environment.
 * @returns the absolute `$DSH_HOME`, else `~/.dsh`.
 */
export function dshHomeOf(environment = process.env) {
  const configured = environment.DSH_HOME;
  return configured ? resolve(configured) : join(homedir(), ".dsh");
}

/**
 * The shared agent configuration home.
 * @param {Record<string, string | undefined>} environment - process environment.
 * @returns the absolute `$DSH_AGENTS_HOME`, else `~/.agents`.
 */
export function agentsHomeOf(environment = process.env) {
  const configured = environment.DSH_AGENTS_HOME;
  return configured ? resolve(configured) : join(homedir(), ".agents");
}

/**
 * Whether a path exists, in any form.
 * @param {string} path - candidate path.
 * @returns true when `stat` succeeds.
 */
async function pathExists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * The version stamp of one file: its modification time and size. Any write
 * changes at least one of them on every filesystem this panel talks to.
 * @param {import("node:fs").Stats} info - stat of the file.
 * @returns the version string.
 */
export function versionOf(info) {
  return `${info.mtimeMs}:${info.size}`;
}

/**
 * The nearest ancestor of `start` holding `.git`, which is what both the
 * instruction loader and the skill provider use as the project root.
 * @param {string} start - absolute directory to search from.
 * @returns the project root, or undefined when no ancestor is a repository.
 */
export async function findProjectRoot(start) {
  let directory = resolve(start);
  for (;;) {
    if (await pathExists(join(directory, ".git"))) return directory;
    const parent = dirname(directory);
    if (parent === directory) return undefined;
    directory = parent;
  }
}

/**
 * The directories from `root` down to `target`, inclusive, in broad-to-specific
 * order. A target outside the root yields the root alone.
 * @param {string} root - project root.
 * @param {string} target - session working directory.
 * @returns the directory chain.
 */
export function directoriesBetween(root, target) {
  const from = resolve(root);
  const to = resolve(target);
  const steps = relative(from, to);
  const directories = [from];
  if (steps === "" || steps.startsWith("..") || isAbsolute(steps)) return directories;
  let current = from;
  for (const segment of steps.split(/[/\\]/u).filter(Boolean)) {
    current = join(current, segment);
    directories.push(current);
  }
  return directories;
}

/**
 * The AGENTS.md candidates in the order the session loads them: the two
 * user-global homes, then every project directory from the project root down
 * to the workspace, base candidates before local overlays.
 * @param {{ cwd: string, projectRoot?: string, dshHome: string, agentsHome: string }} options - discovery inputs.
 * @returns candidate records, `exists` not yet resolved.
 */
export function instructionCandidates(options) {
  const { cwd, projectRoot, dshHome, agentsHome } = options;
  const rows = [];
  for (const [home, origin] of [[dshHome, "dsh-home"], [agentsHome, "agents-home"]]) {
    rows.push({
      path: join(home, USER_GLOBAL_FILE),
      name: USER_GLOBAL_FILE,
      directory: home,
      scope: "user",
      origin,
      exists: false,
      atWorkspace: false,
    });
  }
  for (const directory of directoriesBetween(projectRoot ?? cwd, cwd)) {
    for (const candidate of [...BASE_CANDIDATES, ...LOCAL_CANDIDATES]) {
      rows.push({
        path: join(directory, candidate),
        name: candidate,
        directory,
        scope: "project",
        origin: "project",
        exists: false,
        atWorkspace: directory === resolve(cwd),
      });
    }
  }
  return rows;
}

/**
 * The AGENTS.md candidates annotated with existence, size, and version.
 * @param {{ cwd: string, projectRoot?: string, dshHome: string, agentsHome: string }} options - discovery inputs.
 * @returns the annotated candidates, in load order.
 */
export async function describeInstructionFiles(options) {
  const rows = instructionCandidates(options);
  const seen = new Set();
  const files = [];
  for (const row of rows) {
    if (seen.has(row.path)) continue;
    seen.add(row.path);
    const info = await stat(row.path).catch(() => undefined);
    const exists = info?.isFile() === true;
    files.push({
      ...row,
      exists,
      ...(exists ? { bytes: info.size, version: versionOf(info) } : {}),
    });
  }
  return files;
}

/**
 * The local skill roots a new skill can be written to, in provider rank order.
 * @param {{ cwd: string, projectRoot?: string, dshHome: string, agentsHome: string }} options - discovery inputs.
 * @returns root records with an absolute `path`.
 */
export function skillRootsOf(options) {
  const projectRoot = options.projectRoot ?? options.cwd;
  return [
    { source: "project-dsh", label: "project .dsh/skills", path: join(projectRoot, ".dsh", "skills") },
    { source: "project-agents", label: "project .agents/skills", path: join(projectRoot, ".agents", "skills") },
    { source: "user-dsh", label: "user ~/.dsh/skills", path: join(options.dshHome, "skills") },
    { source: "user-agents", label: "user ~/.agents/skills", path: join(options.agentsHome, "skills") },
  ];
}

/**
 * Read the YAML frontmatter fields a skill declares, without pulling in a YAML
 * parser: flat `key: value` lines, quoted scalars, and the `>`/`|` block
 * scalars the skill files use for multi-line descriptions.
 * @param {string} text - the SKILL.md text.
 * @returns the frontmatter fields, or an empty object when there is none.
 */
export function parseFrontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/u.exec(String(text ?? ""));
  if (match === null) return {};
  const lines = match[1].split(/\r?\n/u);
  const fields = {};
  for (let index = 0; index < lines.length; index += 1) {
    const field = /^([A-Za-z][A-Za-z0-9_-]*):(.*)$/u.exec(lines[index]);
    if (field === null) continue;
    const key = field[1];
    let value = field[2].trim();
    if (/^[>|][+-]?$/u.test(value)) {
      const folded = value.startsWith(">");
      const parts = [];
      let cursor = index + 1;
      while (cursor < lines.length && (/^\s/u.test(lines[cursor]) || lines[cursor].trim() === "")) {
        parts.push(lines[cursor].trim());
        cursor += 1;
      }
      index = cursor - 1;
      value = folded ? parts.join(" ").replace(/\s+/gu, " ").trim() : parts.join("\n").trim();
    } else {
      value = value.replace(/^(['"])([\s\S]*)\1$/u, "$2").trim();
    }
    fields[key] = value;
  }
  return fields;
}

/**
 * The skills that exist on disk under the roots the session scans. This is the
 * filesystem truth the panel edits; whether the session catalog actually lists
 * one is the Client's separate question.
 * @param {{ cwd: string, projectRoot?: string, dshHome: string, agentsHome: string }} options - discovery inputs.
 * @returns skill rows sorted by name, nearest root winning a duplicate name.
 */
export async function discoverSkills(options) {
  const rows = [];
  const seen = new Set();
  for (const root of skillRootsOf(options)) {
    const entries = await readdir(root.path, { withFileTypes: true }).catch(() => undefined);
    if (entries === undefined) continue;
    for (const entry of entries) {
      const path = entry.isDirectory()
        ? join(root.path, entry.name, SKILL_FILE)
        : entry.isFile() && entry.name.endsWith(".md") ? join(root.path, entry.name) : undefined;
      if (path === undefined) continue;
      const info = await stat(path).catch(() => undefined);
      if (info?.isFile() !== true) continue;
      const text = info.size > MAX_SKILL_BYTES ? "" : await readFile(path, "utf8").catch(() => "");
      const front = parseFrontmatter(text);
      const fallback = entry.name.replace(/\.md$/u, "");
      const name = typeof front.name === "string" && front.name !== "" ? front.name : fallback;
      if (seen.has(name)) continue;
      seen.add(name);
      const valid = SKILL_NAME.test(name)
        && typeof front.description === "string" && front.description.trim() !== "";
      rows.push({
        name,
        path,
        description: typeof front.description === "string" ? front.description.trim() : "",
        source: root.source,
        root: root.path,
        valid,
      });
    }
  }
  return rows.sort((left, right) => left.name.localeCompare(right.name));
}

/**
 * Resolve one workspace's discovery inputs.
 * @param {string} cwd - the session working directory.
 * @param {Record<string, string | undefined>} environment - process environment.
 * @returns resolved discovery inputs.
 */
export async function contextOf(cwd, environment = process.env) {
  const workspace = resolve(cwd);
  const projectRoot = await findProjectRoot(workspace);
  return {
    cwd: workspace,
    projectRoot: projectRoot ?? workspace,
    dshHome: dshHomeOf(environment),
    agentsHome: agentsHomeOf(environment),
    /** The account home, so the panel can abbreviate paths with `~`. */
    home: homedir(),
  };
}

/**
 * Everything the panel shows before anyone edits: the instruction chain and the
 * roots a new skill can go in.
 * @param {string} cwd - the session working directory.
 * @param {Record<string, string | undefined>} environment - process environment.
 * @returns the overview payload.
 */
export async function overviewOf(cwd, environment = process.env) {
  const context = await contextOf(cwd, environment);
  const instructions = await describeInstructionFiles(context);
  const skillRoots = [];
  for (const root of skillRootsOf(context)) {
    skillRoots.push({ ...root, exists: await pathExists(root.path) });
  }
  const skills = await discoverSkills(context);
  return { ...context, instructions, skillRoots, skills };
}

/**
 * The roots this panel may write to: the workspace, its project root, and the
 * two user homes.
 * @param {{ cwd: string, projectRoot?: string, dshHome: string, agentsHome: string }} context - resolved discovery inputs.
 * @returns absolute roots.
 */
export function writableRootsOf(context) {
  return [context.cwd, context.projectRoot ?? context.cwd, context.dshHome, context.agentsHome];
}

/**
 * Whether a path lies inside one of the allowed roots.
 * @param {string} path - candidate path.
 * @param {readonly string[]} roots - allowed roots.
 * @returns true when the path is one of the roots or below one.
 */
export function isWritablePath(path, roots) {
  const target = resolve(path);
  return roots.some((root) => {
    const steps = relative(resolve(root), target);
    return steps === "" || (!steps.startsWith("..") && !isAbsolute(steps));
  });
}

/**
 * Reject a path no filesystem accepts.
 * @param {unknown} path - candidate path.
 */
function assertSafePath(path) {
  if (typeof path !== "string" || path.trim() === "") throw failure("A path is required.");
  if (path.includes("\u0000")) throw failure("The path contains a NUL character.");
}

/**
 * A failure the route reports with its own code.
 * @param {string} message - user-facing reason.
 * @param {string} code - stable failure code.
 * @returns the error to throw.
 */
function failure(message, code = "bad-request") {
  const error = new Error(message);
  error.code = code;
  return error;
}

/**
 * Read one UTF-8 file for the panel.
 * @param {string} path - absolute file path.
 * @returns path, content, byte size, and version.
 */
export async function readAgentFile(path) {
  assertSafePath(path);
  const target = resolve(path);
  const info = await stat(target).catch(() => undefined);
  if (info === undefined) throw failure("The file does not exist.", "missing");
  if (!info.isFile()) throw failure("The path is not a regular file.", "not-a-file");
  if (info.size > MAX_SOURCE_BYTES) {
    throw failure(`The file is larger than ${MAX_SOURCE_BYTES} bytes.`, "too-large");
  }
  const buffer = await readFile(target);
  if (buffer.includes(0)) throw failure("The file is not UTF-8 text.", "not-text");
  return { path: target, content: buffer.toString("utf8"), bytes: info.size, version: versionOf(info) };
}

/**
 * Write one UTF-8 file, refusing to clobber a version the caller did not see.
 * @param {string} path - absolute file path.
 * @param {string} content - complete new content.
 * @param {{ version?: string | null, create?: boolean }} options - expected version; `null` or omitted means "any or none".
 *   `create` refuses an existing file.
 * @returns the written path, byte size, and new version.
 */
export async function writeAgentFile(path, content, options = {}) {
  assertSafePath(path);
  if (typeof content !== "string") throw failure("Content is required.");
  const target = resolve(path);
  const info = await stat(target).catch(() => undefined);
  const current = info === undefined ? null : versionOf(info);
  if (options.create === true && info !== undefined) {
    throw failure("The file already exists.", "exists");
  }
  if (options.version !== undefined && options.version !== null && options.version !== current) {
    const error = failure("The file changed on disk since it was opened.", "conflict");
    error.current = current;
    throw error;
  }
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content, "utf8");
  const written = await stat(target);
  return { path: target, bytes: written.size, version: versionOf(written) };
}

/**
 * Compose a new skill's `SKILL.md`. The frontmatter carries exactly the fields
 * the filesystem skill provider requires; the body is a starting point.
 * @param {{ name: string, description?: string, body?: string }} input - skill fields.
 * @returns the file text.
 */
export function skillTemplate(input) {
  const description = String(input.description ?? "").replace(/\s+/gu, " ").trim()
    || `${input.name} skill`;
  const body = typeof input.body === "string" && input.body.trim() !== ""
    ? input.body.replace(/\s+$/u, "")
    : [
      `# ${input.name}`,
      "",
      "Explain when this skill applies and the steps to follow.",
      "",
      "## Steps",
      "",
      "1.",
      "",
    ].join("\n").replace(/\s+$/u, "");
  return [
    "---",
    `name: ${input.name}`,
    `description: ${JSON.stringify(description)}`,
    "---",
    "",
    body,
    "",
  ].join("\n");
}

/**
 * Create `<root>/<name>/SKILL.md` without touching an existing skill.
 * @param {{ cwd: string, root?: string, name: string, description?: string, body?: string }} input - creation request.
 * @param {Record<string, string | undefined>} environment - process environment.
 * @returns the created path plus the root it went in.
 */
export async function createSkill(input, environment = process.env) {
  const context = await contextOf(input.cwd, environment);
  const roots = skillRootsOf(context);
  const root = roots.find((candidate) => candidate.source === input.root) ?? roots[0];
  const skillName = String(input.name ?? "").trim();
  if (!SKILL_NAME.test(skillName)) {
    throw failure("Skill names use lowercase letters, digits and single hyphens.", "bad-name");
  }
  const path = join(root.path, skillName, SKILL_FILE);
  const written = await writeAgentFile(path, skillTemplate({ ...input, name: skillName }), { create: true });
  return { ...written, source: root.source, name: skillName };
}

/**
 * Read one JSON request body under the route's size cap.
 * @param {import("node:http").IncomingMessage} request - the incoming request.
 * @returns the parsed body.
 */
async function readJsonBody(request) {
  const chunks = [];
  let total = 0;
  for await (const chunk of request) {
    total += chunk.length;
    if (total > MAX_REQUEST_BYTES) throw failure("The request body is too large.", "too-large");
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString("utf8").trim();
  return text === "" ? {} : JSON.parse(text);
}

/**
 * Dispatch one panel request. Every write is confined to the roots derived
 * from the request's own `cwd`, never to a path the caller invents.
 * @param {{ connection: object }} scope - the Host context carrying the services.
 * @param {import("node:http").IncomingMessage} request - the incoming request.
 * @param {import("node:http").ServerResponse} response - the response to complete.
 * @returns the completed response.
 */
async function handle(scope, request, response) {
  const send = (status, payload) => {
    if (response.writableEnded) return;
    response.statusCode = status;
    response.setHeader("content-type", "application/json; charset=utf-8");
    response.setHeader("cache-control", "no-store");
    response.end(JSON.stringify(payload));
  };
  try {
    const rejection = scope.connection.requestRejection(request);
    if (rejection !== undefined) {
      return send(rejection, {
        ok: false,
        error: rejection === 401
          ? "This browser is not signed in."
          : "This page is not allowed to call the API.",
      });
    }
    if (request.method !== "POST") return send(405, { ok: false, error: "Use POST." });
    const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
    const operation = pathname.startsWith(ROUTE) ? pathname.slice(ROUTE.length) : "";
    const body = await readJsonBody(request);

    if (operation === "/overview") {
      if (typeof body.cwd !== "string") return send(400, { ok: false, error: "A workspace path is required." });
      return send(200, { ok: true, overview: await overviewOf(body.cwd) });
    }

    if (operation === "/read") {
      return send(200, { ok: true, file: await readAgentFile(body.path) });
    }

    if (operation === "/write") {
      if (typeof body.cwd !== "string") return send(400, { ok: false, error: "A workspace path is required." });
      const context = await contextOf(body.cwd);
      if (!isWritablePath(body.path, writableRootsOf(context))) {
        return send(403, {
          ok: false,
          code: "outside-workspace",
          error: "This file is outside the workspace, its project root, and your agent homes.",
        });
      }
      const written = await writeAgentFile(body.path, body.content, {
        version: body.version ?? null,
        create: body.create === true,
      });
      return send(200, { ok: true, file: written });
    }

    if (operation === "/skill") {
      if (typeof body.cwd !== "string") return send(400, { ok: false, error: "A workspace path is required." });
      return send(200, { ok: true, skill: await createSkill(body) });
    }

    return send(404, { ok: false, error: "Unknown operation." });
  } catch (error) {
    const code = typeof error?.code === "string" ? error.code : "failed";
    const status = code === "conflict" || code === "exists" ? 409 : code === "missing" ? 404 : 400;
    return send(status, {
      ok: false,
      code,
      error: String(error?.message ?? error),
      ...(error?.current === undefined ? {} : { current: error.current }),
    });
  }
}

/**
 * Mount the panel's routes on the browser carrier. The exact prefix route goes
 * through Connection's browser authentication, so only the signed-in page
 * reaches it.
 * @param {import('@deepseek-ai/cordis').Context} ctx - Host plugin context.
 */
export function apply(ctx) {
  ctx.inject(["webServer", "connection"], (scope) => {
    scope.effect(() => scope.webServer.register({
      kind: "prefix",
      path: ROUTE,
      handler: (request, response) => handle(scope, request, response),
    }), "agent-files: agent files route");
  });
}
