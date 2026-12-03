# @local/agent-files

A **Skills** control — a robot glyph with the word *Skills* — in the composer's
tool row, immediately after **Add files** and the mode chips. It opens
everything the current workspace loads for the agent:

- the **AGENTS.md chain** — the user-global file in `$DSH_HOME` and
  `$DSH_AGENTS_HOME`, then `AGENTS.md`, `CLAUDE.md`, `AGENTS.local.md` and
  `CLAUDE.local.md` from the project root down to the workspace directory;
- the **skills** of this session — the catalog the session resolves, including
  bundled and preset skills, with the instruction file of each.

Every row shows its path, a scope badge (`workspace`, `project`, `user`,
`bundled`) and two actions:

| Action | What it does |
|---|---|
| **Open** | Opens the file in the right sidebar's preview tab. |
| **Edit** | Opens a built-in editor in the popover; **Save** writes the file back. |
| **Create** | On a missing candidate row (workspace files and the two user-global `AGENTS.md`), opens the editor on an empty buffer; saving creates the file. |
| **Discard changes** | In the editor, arms on the first press and reloads the file from disk on the second. |
| **Reload from disk** | Offered after a detected concurrent edit; **Overwrite anyway** is the explicit alternative. |

The header carries a **Refresh** button that re-reads the instruction chain and
re-asks the session's skill catalog. The subtitle always names the workspace the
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
npm test          # 19 tests: unit discovery/confinement/version/skill cases,
                  # then route integration cases driven through apply()
```

In the running Web GUI, the control appears beside **Add files** whenever the
session has a workspace. Open it, use **Refresh**, edit `AGENTS.md`, and create
a skill under the project's `.agents/skills` root to watch it appear.
