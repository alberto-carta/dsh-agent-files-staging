# @local/agent-files

A **Skills** control — a robot glyph with the word *Skills* — in the composer's
tool row, immediately after **Add files** and the mode chips. It opens
everything the current workspace loads for the agent:

- the **AGENTS.md chain** — the user-global file in `$DSH_HOME` and
  `$DSH_AGENTS_HOME`, then `AGENTS.md`, `CLAUDE.md`, `AGENTS.local.md` and
  `CLAUDE.local.md` from the project root down to the workspace directory;
- the **skills** — every `<name>/SKILL.md` and flat `<name>.md` under the scanned
  skill roots, each marked **loaded** or **not listed** by the session catalog,
  plus catalog entries that have no local file (bundled and preset skills).

Existing instruction files are listed; the candidates that do not exist yet are
folded under a **not created yet (n)** disclosure, so the list opens on what the
workspace actually loads. Every row shows its path, a scope badge (`workspace`,
`project`, `user`, `bundled`) and two actions:

| Action | What it does |
|---|---|
| **Open** | Opens the file in the right sidebar's preview tab. |
| **Edit** | Opens a built-in editor in the popover; **Save** writes the file back. |
| **Create** | On a missing candidate row (workspace files and the two user-global `AGENTS.md`), opens the editor on an empty buffer; saving creates the file. |
| **+** | On a skill row, inserts `/name ` at the composer caret, so the next message asks for that skill. |
| **Discard changes** | In the editor, arms on the first press and reloads the file from disk on the second. |
| **Reload from disk** | Offered after a detected concurrent edit; **Overwrite anyway** is the explicit alternative. |

The header carries a **Refresh** button that re-reads the instruction chain and
both halves of the skill view. The subtitle always names the workspace the
panel is describing. The Skills section carries **New skill**, which writes
`<location>/<name>/SKILL.md` with the frontmatter the filesystem skill provider
parses, waits for the catalog to list it, then returns to the list with the new
row highlighted — or says plainly that the watcher has not listed it yet.

## How it is wired

| Half | File | Responsibility |
|---|---|---|
| Host | `index.js` | Discovery, path confinement, versioned reads and writes, skill creation; one authenticated prefix route under `/agent-files/api`. |
| Client | `client.js` | The composer control, the popover, the editor and the creation form. |

The Client half never picks a path on its own for a write: the request carries
the session workspace, and the Host confines the target to the workspace, its
project root, `$DSH_HOME` and `$DSH_AGENTS_HOME`. Bundled skills that live
inside the application bundle stay readable but cannot be saved.

## Discovery rules

These mirror the shipped defaults, so the list is what the session really loads:

- Project root: the nearest ancestor holding `.git`; without one, the
  workspace directory itself.
- Instruction candidates: `AGENTS.md` and `CLAUDE.md`, then `AGENTS.local.md`
  and `CLAUDE.local.md`, in every directory from the project root down to the
  workspace.
- User-global instruction file: `AGENTS.md` in `$DSH_HOME` (or `~/.dsh`) and in
  `$DSH_AGENTS_HOME` (or `~/.agents`).
- Skill roots: `<project>/.dsh/skills`, `<project>/.agents/skills`,
  `<dshHome>/skills`, `<agentsHome>/skills`.

The **+** action writes into the composer, so it is unavailable while the panel
shows an editor with unsaved text; the token is still inserted, and the panel
stays open so nothing typed is lost.

A row does not reflect a profile that reconfigures
`@deepseek-ai/dsh-agent-instructions` (`instructionFileCandidates`,
`projectRootMarkers`) or adds `customSkillDirs` to
`@deepseek-ai/dsh-skill-filesystem`; those overrides are not read.

## Behaviour notes

- The popover stays anchored to the control while the viewport changes; it opens
  above the control and drops below it when there is no room above.
- The trigger, `Escape` and an outside press all refuse to discard unsaved editor
  text and say so; only **Save** or the armed **Discard changes** leave a dirty
  buffer. `Tab` cycles inside the card and focus returns to the trigger on close.
- A save marks the buffer clean only when the text sent is still the text on
  screen, and the textarea is read-only while the write is in flight.

## Mentioning a skill in a prompt

The composer already has the keyboard path, shipped with the Web client: type
`/` anywhere in the draft (start, or after a space) and the menu lists the
session's commands and skills; filter by typing, move with the arrow keys or the
mouse, and `Tab`/`Enter` inserts `/name `. `Escape` leaves the menu.

The **+** on a skill row is the mouse path to the same token. Both produce a
plain `/name` gesture, which the Host recognizes anywhere in the sentence (a
whitespace-bounded token, so `/usr/bin` is not a gesture) and answers by loading
that skill's body into the step — that is the guarantee, not a suggestion in the
text. A skill the session does not list yet uses the same token but resolves to
nothing, so its **+** is disabled.

## Why skills are read twice

The panel lists skills from the filesystem and marks each one with the session
catalog's answer, instead of showing the catalog alone. The marker is decided
only when the catalog reports at least one skill: a catalog that answers with an
empty list leaves the marker off rather than claiming a working skill is unlisted. The catalog only reports
user-invocable skills that its provider registered, so a file that exists but is
not (or not yet) listed would otherwise be invisible — and it is exactly that
file the user wants to fix. A file whose frontmatter the loader will reject is
shown with an `invalid frontmatter` marker instead of being hidden.

## Known limitations

- The version guard compares modification time and size, so a same-size write
  that lands in the same filesystem timestamp tick is not detected. A detected
  race offers **Reload from disk** or **Overwrite anyway**.
- Saving `AGENTS.md` does not restart a turn: the running agent picks the new
  text up on its next filesystem touch or session resume, exactly as an edit
  from any other editor would.
- A newly created skill reaches the session catalog through the skill
  provider's directory watcher; the panel polls for a few seconds and reports
  honestly when the watcher has not listed it yet.

## Verify

```sh
npm test          # 22 tests: unit discovery/confinement/version/skill cases,
                  # then route integration cases driven through apply()
```

In the running Web GUI, the control appears beside **Add files** whenever the
session has a workspace. Open it, use **Refresh**, edit `AGENTS.md`, and create
a skill under the project's `.agents/skills` root to watch it appear.
