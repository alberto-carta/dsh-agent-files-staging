/**
 * Unit tests for the agent-files Host half: discovery order, project-root
 * selection, write confinement, versioned reads and writes, and skill
 * creation. Every case runs in a throwaway tree under the OS temporary
 * directory, so nothing touches the real homes.
 */
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

import {
  contextOf,
  createSkill,
  directoriesBetween,
  discoverSkills,
  findProjectRoot,
  instructionCandidates,
  isWritablePath,
  overviewOf,
  parseFrontmatter,
  readAgentFile,
  skillTemplate,
  versionOf,
  writeAgentFile,
  writableRootsOf,
} from "../index.js";

let root;
let project;
let workspace;
let dshHome;
let agentsHome;
let environment;

before(async () => {
  root = await mkdtemp(join(tmpdir(), "agent-files-"));
  project = join(root, "project");
  workspace = join(project, "sub");
  dshHome = join(root, "home-dsh");
  agentsHome = join(root, "home-agents");
  await mkdir(join(project, ".git"), { recursive: true });
  await mkdir(workspace, { recursive: true });
  await mkdir(join(project, ".agents", "skills", "sweep"), { recursive: true });
  await mkdir(join(dshHome, "skills"), { recursive: true });
  await mkdir(agentsHome, { recursive: true });
  await writeFile(join(project, "AGENTS.md"), "# project\n", "utf8");
  await writeFile(join(workspace, "AGENTS.md"), "# sub\n", "utf8");
  await writeFile(join(workspace, "CLAUDE.local.md"), "# local\n", "utf8");
  await writeFile(join(dshHome, "AGENTS.md"), "# user\n", "utf8");
  environment = { DSH_HOME: dshHome, DSH_AGENTS_HOME: agentsHome };
});

after(async () => {
  await rm(root, { recursive: true, force: true });
});

test("directoriesBetween walks from the project root down to the workspace", () => {
  assert.deepEqual(directoriesBetween(project, workspace), [project, workspace]);
  assert.deepEqual(directoriesBetween(project, project), [project]);
  assert.deepEqual(directoriesBetween(workspace, project), [workspace]);
});

test("findProjectRoot stops at the nearest .git directory", async () => {
  assert.equal(await findProjectRoot(workspace), project);
});

test("instruction candidates load user globals before project files", () => {
  const rows = instructionCandidates({ cwd: workspace, projectRoot: project, dshHome, agentsHome });
  const paths = rows.map((row) => row.path);
  assert.deepEqual(paths, [
    join(dshHome, "AGENTS.md"),
    join(agentsHome, "AGENTS.md"),
    join(project, "AGENTS.md"),
    join(project, "CLAUDE.md"),
    join(project, "AGENTS.local.md"),
    join(project, "CLAUDE.local.md"),
    join(workspace, "AGENTS.md"),
    join(workspace, "CLAUDE.md"),
    join(workspace, "AGENTS.local.md"),
    join(workspace, "CLAUDE.local.md"),
  ]);
  assert.equal(rows[0].scope, "user");
  assert.equal(rows[2].scope, "project");
  assert.equal(rows.at(-1).atWorkspace, true);
});

test("the overview reports which candidates exist and where skills live", async () => {
  const overview = await overviewOf(workspace, environment);
  assert.equal(overview.cwd, workspace);
  assert.equal(overview.projectRoot, project);
  const existing = overview.instructions.filter((file) => file.exists).map((file) => file.path);
  assert.deepEqual(existing.sort(), [
    join(dshHome, "AGENTS.md"),
    join(project, "AGENTS.md"),
    join(workspace, "AGENTS.md"),
    join(workspace, "CLAUDE.local.md"),
  ].sort());
  const exists = overview.instructions.find((file) => file.path === join(workspace, "AGENTS.md"));
  assert.equal(exists.bytes, 6);
  assert.match(exists.version, /^\d+(\.\d+)?:\d+$/u);
  assert.deepEqual(
    overview.skillRoots.map((entry) => entry.source),
    ["project-dsh", "project-agents", "user-dsh", "user-agents"],
  );
  assert.equal(overview.skillRoots.find((entry) => entry.source === "project-agents").exists, true);
  assert.equal(overview.skillRoots.find((entry) => entry.source === "project-dsh").exists, false);
});

test("writes are confined to the workspace, its project root and the agent homes", async () => {
  const context = await contextOf(workspace, environment);
  const roots = writableRootsOf(context);
  assert.equal(isWritablePath(join(workspace, "AGENTS.md"), roots), true);
  assert.equal(isWritablePath(join(project, ".dsh", "skills", "x", "SKILL.md"), roots), true);
  assert.equal(isWritablePath(join(dshHome, "AGENTS.md"), roots), true);
  assert.equal(isWritablePath(join(agentsHome, "skills", "x", "SKILL.md"), roots), true);
  assert.equal(isWritablePath(join(root, "elsewhere.txt"), roots), false);
  assert.equal(isWritablePath(join(project, "..", "escaped.txt"), roots), false);
});

test("reading reports text, version and typed failures", async () => {
  const file = await readAgentFile(join(workspace, "AGENTS.md"));
  assert.equal(file.content, "# sub\n");
  assert.equal(file.bytes, 6);

  await assert.rejects(readAgentFile(join(workspace, "MISSING.md")), (error) => error.code === "missing");

  const binary = join(workspace, "binary.bin");
  await writeFile(binary, Buffer.from([1, 0, 2]));
  await assert.rejects(readAgentFile(binary), (error) => error.code === "not-text");
});

test("writing refuses a stale version and an existing create target", async () => {
  const path = join(workspace, "NOTES.md");
  const created = await writeAgentFile(path, "one\n", { version: null });
  assert.equal(created.bytes, 4);

  const stale = created.version;
  await writeAgentFile(path, "two\n", { version: stale });
  await assert.rejects(
    writeAgentFile(path, "three\n", { version: stale }),
    (error) => error.code === "conflict" && error.current !== stale,
  );
  assert.equal((await readAgentFile(path)).content, "two\n");

  await assert.rejects(writeAgentFile(path, "x\n", { create: true }), (error) => error.code === "exists");
});

test("the version stamp follows a write", async () => {
  const before = versionOf(await stat(join(workspace, "AGENTS.md")));
  await writeAgentFile(join(workspace, "AGENTS.md"), "# sub updated\n", { version: null });
  const after = versionOf(await stat(join(workspace, "AGENTS.md")));
  assert.notEqual(before, after);
});

test("a generated skill carries the frontmatter the loader parses", () => {
  const text = skillTemplate({ name: "my-skill", description: "  Does   one thing.  " });
  assert.ok(text.startsWith("---\nname: my-skill\ndescription: \"Does one thing.\"\n---\n"));
  assert.match(text, /# my-skill/u);
  assert.ok(text.endsWith("\n"));
});

test("creating a skill writes the bundle and refuses a duplicate", async () => {
  const created = await createSkill({
    cwd: workspace,
    root: "project-agents",
    name: "new-skill",
    description: "Test skill",
  }, environment);
  assert.equal(created.source, "project-agents");
  assert.equal(created.path, join(project, ".agents", "skills", "new-skill", "SKILL.md"));
  const body = await readFile(created.path, "utf8");
  assert.match(body, /^---\nname: new-skill\ndescription: "Test skill"\n---\n/u);

  await assert.rejects(
    createSkill({ cwd: workspace, root: "project-agents", name: "new-skill" }, environment),
    (error) => error.code === "exists",
  );
  await assert.rejects(
    createSkill({ cwd: workspace, root: "project-agents", name: "Not Kebab" }, environment),
    (error) => error.code === "bad-name",
  );
});

test("an unknown skill root falls back to the first provider root", async () => {
  const created = await createSkill({
    cwd: workspace,
    root: "nowhere",
    name: "fallback-skill",
  }, environment);
  assert.equal(created.source, "project-dsh");
  assert.equal(created.path, join(project, ".dsh", "skills", "fallback-skill", "SKILL.md"));
});

test("frontmatter reads plain, quoted and folded-block values", () => {
  const folded = [
    "---",
    "name: sweep-orchestrator",
    "description: >",
    "  Orchestrate parameter sweeps",
    "  and convergence tests.",
    "allowed-tools: Bash, Read",
    "---",
    "",
    "# Body",
  ].join("\n");
  assert.deepEqual(parseFrontmatter(folded), {
    name: "sweep-orchestrator",
    description: "Orchestrate parameter sweeps and convergence tests.",
    "allowed-tools": "Bash, Read",
  });
  assert.equal(parseFrontmatter('---\nname: "x"\n---\n').name, "x");
  assert.deepEqual(parseFrontmatter("# no frontmatter\n"), {});
});

test("discoverSkills finds directory bundles and flat files under the scanned roots", async () => {
  const nested = join(project, ".agents", "skills", "sweep-orchestrator");
  await mkdir(nested, { recursive: true });
  await writeFile(join(nested, "SKILL.md"), [
    "---",
    "name: sweep-orchestrator",
    "description: >",
    "  Orchestrate sweeps",
    "  and convergence tests.",
    "---",
    "",
    "# Sweep",
  ].join("\n"), "utf8");
  await writeFile(join(project, ".agents", "skills", "flat-skill.md"), "---\nname: flat-skill\ndescription: Flat file\n---\n", "utf8");
  await writeFile(join(project, ".agents", "skills", "broken.md"), "---\nname: broken\n---\n", "utf8");

  const context = await contextOf(workspace, environment);
  const rows = await discoverSkills(context);
  const sweep = rows.find((row) => row.name === "sweep-orchestrator");
  assert.ok(sweep !== undefined);
  assert.equal(sweep.source, "project-agents");
  assert.equal(sweep.path, join(nested, "SKILL.md"));
  assert.equal(sweep.description, "Orchestrate sweeps and convergence tests.");
  assert.equal(sweep.valid, true);

  const flat = rows.find((row) => row.name === "flat-skill");
  assert.equal(flat.path, join(project, ".agents", "skills", "flat-skill.md"));

  const broken = rows.find((row) => row.name === "broken");
  assert.equal(broken.valid, false, "a skill without a description is reported but marked invalid");
  assert.deepEqual(rows.map((row) => row.name), [...rows.map((row) => row.name)].sort());
});

test("the overview carries the skills found on disk", async () => {
  const overview = await overviewOf(workspace, environment);
  assert.ok(overview.skills.some((row) => row.name === "sweep-orchestrator"));
  assert.ok(overview.skills.some((row) => row.name === "new-skill"), "a skill created earlier is discovered too");
});
