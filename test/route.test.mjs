/**
 * Integration tests for the agent-files route: the Host plugin is applied to a
 * fake Cordis context that captures the registered prefix route, then the
 * route is driven with Fetch-shaped requests and node-style responses. This
 * tier covers the wiring a unit test cannot see: operation dispatch, body
 * parsing, the browser-authentication rejection, and write confinement.
 */
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

import { apply } from "../index.js";

let root;
let workspace;
let dshHome;
let agentsHome;
let route;

before(async () => {
  root = await mkdtemp(join(tmpdir(), "agent-files-route-"));
  workspace = join(root, "project", "sub");
  dshHome = join(root, "home-dsh");
  agentsHome = join(root, "home-agents");
  await mkdir(join(root, "project", ".git"), { recursive: true });
  await mkdir(workspace, { recursive: true });
  await mkdir(join(dshHome, "skills"), { recursive: true });
  await mkdir(agentsHome, { recursive: true });
  await writeFile(join(workspace, "AGENTS.md"), "# workspace\n", "utf8");
  process.env.DSH_HOME = dshHome;
  process.env.DSH_AGENTS_HOME = agentsHome;

  const fake = {
    effect(factory) {
      return factory();
    },
    webServer: {
      register(registered) {
        route = registered;
        return () => {};
      },
    },
    connection: {
      requestRejection() {
        return undefined;
      },
    },
  };
  // The plugin only needs `ctx.inject`, which runs the callback against the
  // service-carrying scope.
  apply({ inject: (_services, callback) => callback(fake) });
});

after(async () => {
  await rm(root, { recursive: true, force: true });
});

/** Drive the captured route once and return the decoded JSON payload. */
async function call(operation, body, options = {}) {
  const payload = body === undefined ? "" : JSON.stringify(body);
  const request = {
    method: options.method ?? "POST",
    url: `/agent-files/api${operation}`,
    headers: { "content-type": "application/json" },
    async *[Symbol.asyncIterator]() {
      if (payload !== "") yield Buffer.from(payload);
    },
  };
  const result = { statusCode: 0, headers: {}, body: "" };
  const response = {
    get writableEnded() {
      return result.body !== "";
    },
    get statusCode() {
      return result.statusCode;
    },
    set statusCode(code) {
      result.statusCode = code;
    },
    setHeader(name, value) {
      result.headers[name] = value;
    },
    end(text) {
      result.body = text ?? "";
    },
  };
  await route.handler(request, response);
  return { status: result.statusCode, headers: result.headers, body: JSON.parse(result.body) };
}

test("the route is registered as a prefix under the plugin's own path", () => {
  assert.equal(route.kind, "prefix");
  assert.equal(route.path, "/agent-files/api");
});

test("overview reports the instruction chain for the workspace", async () => {
  const response = await call("/overview", { cwd: workspace });
  assert.equal(response.status, 200);
  assert.equal(response.body.ok, true);
  const files = response.body.overview.instructions.filter((file) => file.exists).map((file) => file.path);
  assert.deepEqual(files, [join(workspace, "AGENTS.md")]);
  assert.equal(response.body.overview.projectRoot, join(root, "project"));
});

test("read returns the file, and a missing file answers 404", async () => {
  const read = await call("/read", { path: join(workspace, "AGENTS.md") });
  assert.equal(read.status, 200);
  assert.equal(read.body.file.content, "# workspace\n");

  const missing = await call("/read", { path: join(workspace, "MISSING.md") });
  assert.equal(missing.status, 404);
  assert.equal(missing.body.code, "missing");
});

test("write stays inside the allowed roots", async () => {
  const blocked = await call("/write", {
    cwd: workspace,
    path: join(root, "outside.txt"),
    content: "nope\n",
  });
  assert.equal(blocked.status, 403);
  assert.equal(blocked.body.code, "outside-workspace");

  const allowed = await call("/write", {
    cwd: workspace,
    path: join(workspace, "AGENTS.md"),
    content: "# rewritten\n",
    version: null,
  });
  assert.equal(allowed.status, 200);
  assert.equal(await readFile(join(workspace, "AGENTS.md"), "utf8"), "# rewritten\n");

  const outside = await stat(join(root, "outside.txt")).catch(() => undefined);
  assert.equal(outside, undefined);
});

test("a stale version answers 409 with the current version", async () => {
  const path = join(workspace, "AGENTS.md");
  const first = await call("/write", { cwd: workspace, path, content: "one\n", version: null });
  assert.equal(first.status, 200);
  const stale = first.body.file.version;
  await call("/write", { cwd: workspace, path, content: "two\n", version: stale });
  const conflict = await call("/write", { cwd: workspace, path, content: "three\n", version: stale });
  assert.equal(conflict.status, 409);
  assert.equal(conflict.body.code, "conflict");
  assert.notEqual(conflict.body.current, stale);
});

test("creating a skill writes a SKILL.md under the chosen root", async () => {
  const response = await call("/skill", {
    cwd: workspace,
    root: "project-agents",
    name: "route-skill",
    description: "Created through the route",
  });
  assert.equal(response.status, 200);
  const path = join(root, "project", ".agents", "skills", "route-skill", "SKILL.md");
  assert.equal(response.body.skill.path, path);
  assert.match(await readFile(path, "utf8"), /^---\nname: route-skill\n/u);

  const duplicate = await call("/skill", { cwd: workspace, root: "project-agents", name: "route-skill" });
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.code, "exists");
});

test("unknown operations answer 404 and other methods answer 405", async () => {
  const unknown = await call("/nope", {});
  assert.equal(unknown.status, 404);
  const wrongMethod = await call("/overview", undefined, { method: "GET" });
  assert.equal(wrongMethod.status, 405);
});

test("a rejected browser request never reaches the operation", async () => {
  const rejecting = {
    effect: (factory) => factory(),
    webServer: { register: (registered) => { route = registered; return () => {}; } },
    connection: { requestRejection: () => 401 },
  };
  apply({ inject: (_services, callback) => callback(rejecting) });
  const response = await call("/overview", { cwd: workspace });
  assert.equal(response.status, 401);
  assert.equal(response.body.ok, false);

  const fake = {
    effect: (factory) => factory(),
    webServer: { register: (registered) => { route = registered; return () => {}; } },
    connection: { requestRejection: () => undefined },
  };
  apply({ inject: (_services, callback) => callback(fake) });
});
