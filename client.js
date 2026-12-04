/**
 * agent-files — Client half.
 *
 * One compact pill in the composer tool row, to the right of the Add files (+)
 * control and the mode chips: a robot glyph with the word "Skills". It opens a
 * popover listing what the workspace loads — the AGENTS.md chain and the
 * session's skills — with open-in-sidebar, a built-in editor, a refresh and a
 * new-skill form.
 *
 * The Host half owns discovery, confinement and writes; this page renders and
 * calls it.
 */
window.__ModuleLoader__.load({
  id: '@local/agent-files',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'agent-files'
    const API = '/agent-files/api'
    const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    /** How long the created-skill refresh waits for the skill watcher. */
    const POLL_ATTEMPTS = 16
    const POLL_DELAY_MS = 250
    /** Smallest usable card height, whatever the anchor leaves. */
    const MIN_HEIGHT = 200

    const EN = {
      button: 'Skills',
      buttonHint: 'AGENTS.md files and skills this workspace loads',
      title: 'Agent files',
      close: 'Close',
      refresh: 'Refresh',
      refreshHint: 'Re-read the files and the skill catalog',
      loading: 'Loading…',
      instructions: 'AGENTS.md',
      instructionsHint: 'Read as workspace instructions, broad to specific.',
      skills: 'Skills',
      skillsHint: 'Skills this session can load.',
      newSkill: 'New skill',
      open: 'Open',
      edit: 'Edit',
      create: 'Create',
      missing: 'not created yet',
      badgeProject: 'project',
      badgeUser: 'user',
      badgeBundled: 'bundled',
      badgeWorkspace: 'workspace',
      loaded: 'loaded',
      notLoaded: 'not listed',
      addToPrompt: 'Add this skill to the prompt',
      notLoadedHint: 'The session does not list this skill yet, so the mention would not load it.',
      insertFailed: 'Could not insert into the composer.',
      added: 'Added /{name} to the prompt.',
      invalidSkill: 'invalid frontmatter',
      missingSection: 'not created yet',
      noInstructions: 'No AGENTS.md file is loaded for this workspace yet.',
      noSkills: 'This session loads no skills from disk. Add one with New skill.',
      skillsError: 'The skill catalog could not be read: {error}',
      instructionsError: 'The AGENTS.md list could not be read: {error}',
      saved: 'Saved',
      saveError: 'Could not save: {error}',
      saving: 'Saving…',
      conflict: 'This file changed on disk after you opened it.',
      overwrite: 'Overwrite anyway',
      reload: 'Reload from disk',
      discard: 'Discard changes',
      discardArmed: 'Discard and reload?',
      unsaved: 'Unsaved changes — save or discard first.',
      save: 'Save',
      cancel: 'Cancel',
      newFile: 'This file does not exist yet; Save creates it.',
      creating: 'Creating…',
      created: 'Created {name}.',
      createdWaiting: 'Created {name}, but the skill watcher has not listed it yet — press Refresh in a moment.',
      newSkillTitle: 'New skill',
      newSkillLead: 'Writes <location>/<name>/SKILL.md with the frontmatter the skill loader needs.',
      nameLabel: 'Name',
      nameHint: 'lowercase-with-hyphens',
      descriptionLabel: 'Description',
      descriptionHint: 'One line the agent uses to decide when to load the skill.',
      rootLabel: 'Location',
      createSkill: 'Create skill',
      reopen: 'All files',
      readonly: 'Bundled skills live inside the app and cannot be saved here.',
      rootProjectDsh: 'project .dsh/skills',
      rootProjectAgents: 'project .agents/skills',
      rootUserDsh: 'user ~/.dsh/skills',
      rootUserAgents: 'user ~/.agents/skills',
    }

    const IT = {
      button: 'Skill',
      buttonHint: 'File AGENTS.md e skill caricate da questo workspace',
      title: 'File degli agenti',
      close: 'Chiudi',
      refresh: 'Aggiorna',
      refreshHint: 'Rilegge i file e il catalogo delle skill',
      loading: 'Caricamento…',
      instructions: 'AGENTS.md',
      instructionsHint: 'Letti come istruzioni del workspace, dal generale allo specifico.',
      skills: 'Skill',
      skillsHint: 'Skill che questa sessione può caricare.',
      newSkill: 'Nuova skill',
      open: 'Apri',
      edit: 'Modifica',
      create: 'Crea',
      missing: 'non ancora creato',
      badgeProject: 'progetto',
      badgeUser: 'utente',
      badgeBundled: 'incluse',
      badgeWorkspace: 'workspace',
      loaded: 'caricata',
      notLoaded: 'non elencata',
      addToPrompt: 'Aggiungi questa skill al prompt',
      notLoadedHint: 'La sessione non elenca ancora questa skill: la menzione non la caricherebbe.',
      insertFailed: 'Impossibile inserire nel composer.',
      added: 'Aggiunto /{name} al prompt.',
      invalidSkill: 'frontmatter non valido',
      missingSection: 'non ancora creati',
      noInstructions: 'Nessun AGENTS.md è caricato per questo workspace.',
      noSkills: 'Questa sessione non carica skill da disco. Aggiungine una con Nuova skill.',
      skillsError: 'Impossibile leggere il catalogo delle skill: {error}',
      instructionsError: 'Impossibile leggere la lista AGENTS.md: {error}',
      saved: 'Salvato',
      saveError: 'Salvataggio non riuscito: {error}',
      saving: 'Salvataggio…',
      conflict: 'Il file è cambiato su disco dopo l\'apertura.',
      overwrite: 'Sovrascrivi',
      reload: 'Ricarica dal disco',
      discard: 'Scarta le modifiche',
      discardArmed: 'Scartare e ricaricare?',
      unsaved: 'Modifiche non salvate: salva o scarta prima.',
      save: 'Salva',
      cancel: 'Annulla',
      newFile: 'Il file non esiste ancora; Salva lo crea.',
      creating: 'Creazione…',
      created: '{name} creata.',
      createdWaiting: '{name} creata, ma il watcher delle skill non la elenca ancora: premi Aggiorna tra un istante.',
      newSkillTitle: 'Nuova skill',
      newSkillLead: 'Crea <posizione>/<nome>/SKILL.md con il frontmatter richiesto dal loader.',
      nameLabel: 'Nome',
      nameHint: 'minuscolo-con-trattini',
      descriptionLabel: 'Descrizione',
      descriptionHint: 'Una riga che l\'agente usa per decidere quando caricarla.',
      rootLabel: 'Posizione',
      createSkill: 'Crea skill',
      reopen: 'Tutti i file',
      readonly: 'Le skill incluse vivono dentro l\'app e non si salvano da qui.',
      rootProjectDsh: 'progetto .dsh/skills',
      rootProjectAgents: 'progetto .agents/skills',
      rootUserDsh: 'utente ~/.dsh/skills',
      rootUserAgents: 'utente ~/.agents/skills',
    }

    /** The dictionary key naming each skill root the Host can create in. */
    const ROOT_LABEL = {
      'project-dsh': 'rootProjectDsh',
      'project-agents': 'rootProjectAgents',
      'user-dsh': 'rootUserDsh',
      'user-agents': 'rootUserAgents',
    }

    const styles = {
      button: {
        display: 'inline-flex', alignItems: 'center', gap: '6px', flex: 'none',
        height: '28px', padding: '0 10px', border: 'none', borderRadius: '999px',
        background: 'var(--dsw-specific-selector)', color: 'var(--dsw-alias-label-primary)',
        cursor: 'pointer', font: 'inherit', fontSize: '12px', lineHeight: '16px', fontWeight: 500,
      },
      buttonText: { pointerEvents: 'none' },
      panel: {
        position: 'fixed', zIndex: 70, display: 'flex', flexDirection: 'column',
        pointerEvents: 'auto', borderRadius: '14px', overflow: 'hidden', outline: 'none',
        border: '1px solid var(--dsw-alias-border-l1)', background: 'var(--dsw-alias-bg-overlay)',
        boxShadow: '0 12px 32px color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent)',
      },
      head: { display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '12px 16px 8px' },
      headText: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flex: '1 1 auto' },
      title: { fontSize: '14px', lineHeight: '20px', fontWeight: 600, color: 'var(--dsw-alias-label-primary)' },
      subtitle: {
        fontSize: '11px', lineHeight: '16px', color: 'var(--dsw-alias-label-secondary)',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      },
      headActions: { display: 'flex', alignItems: 'center', gap: '2px', flex: 'none' },
      iconButton: {
        display: 'grid', placeItems: 'center', width: '28px', height: '28px', padding: 0,
        border: '1px solid transparent', borderRadius: '7px', background: 'transparent',
        color: 'var(--dsw-alias-label-secondary)', cursor: 'pointer', fontSize: '13px', lineHeight: '16px',
      },
      body: { display: 'flex', flexDirection: 'column', gap: '10px', overflow: 'auto', padding: '0 16px 12px' },
      sectionHead: { display: 'flex', alignItems: 'center', gap: '8px', padding: '2px 0' },
      sectionTitle: {
        flex: '1 1 auto', fontFamily: MONO, fontSize: '11px', lineHeight: '16px', fontWeight: 700,
        letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--dsw-alias-label-secondary)',
      },
      sectionCount: { flex: 'none', fontSize: '11px', lineHeight: '16px', color: 'var(--dsw-alias-label-secondary)' },
      disclosure: {
        display: 'flex', alignItems: 'center', gap: '6px', width: '100%', padding: '4px 2px',
        border: '1px solid transparent', borderRadius: '7px', background: 'transparent',
        font: 'inherit', fontSize: '11px', lineHeight: '16px', textAlign: 'left',
        color: 'var(--dsw-alias-label-secondary)', cursor: 'pointer',
      },
      state: { flex: 'none', fontSize: '10px', lineHeight: '14px', fontWeight: 600, letterSpacing: '0.2px' },
      list: { display: 'flex', flexDirection: 'column', gap: '2px' },
      row: { display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 2px', borderRadius: '7px' },
      rowHighlight: { background: 'color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent)' },
      rowMain: { display: 'flex', flexDirection: 'column', gap: '1px', minWidth: 0, flex: '1 1 auto' },
      rowTitle: { display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 },
      rowName: {
        fontFamily: MONO, fontSize: '12px', lineHeight: '18px', color: 'var(--dsw-alias-label-primary)',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      },
      rowPath: {
        fontSize: '11px', lineHeight: '16px', color: 'var(--dsw-alias-label-secondary)',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      },
      rowDim: { color: 'var(--dsw-alias-label-dimmed)' },
      badge: {
        flex: 'none', fontSize: '10px', lineHeight: '14px', fontWeight: 600, letterSpacing: '0.2px',
        textTransform: 'uppercase', padding: '0 5px', borderRadius: '999px',
        border: '1px solid var(--dsw-alias-border-l1)', color: 'var(--dsw-alias-label-secondary)',
      },
      rowActions: { display: 'flex', alignItems: 'center', gap: '2px', flex: 'none' },
      quiet: {
        font: 'inherit', fontSize: '12px', lineHeight: '18px', padding: '4px 8px', borderRadius: '7px',
        cursor: 'pointer', color: 'var(--dsw-alias-label-secondary)', background: 'transparent',
        border: '1px solid transparent',
      },
      quietDisabled: { cursor: 'default', color: 'var(--dsw-alias-label-dimmed)' },
      primary: {
        font: 'inherit', fontSize: '12px', lineHeight: '18px', padding: '4px 12px', borderRadius: '7px',
        cursor: 'pointer', color: 'var(--dsw-alias-label-primary-foreground)',
        background: 'var(--dsw-alias-brand-primary)', border: '1px solid transparent',
      },
      button2: {
        font: 'inherit', fontSize: '12px', lineHeight: '18px', padding: '4px 10px', borderRadius: '7px',
        cursor: 'pointer', color: 'var(--dsw-alias-label-primary)', background: 'transparent',
        border: '1px solid var(--dsw-alias-border-l1)',
      },
      divider: { height: '1px', background: 'var(--dsw-alias-border-l1)', margin: '2px 0' },
      editor: { display: 'flex', flexDirection: 'column', gap: '8px', minHeight: 0, flex: '1 1 auto' },
      editorHead: { display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 },
      editorHeadText: { display: 'flex', flexDirection: 'column', gap: '1px', minWidth: 0, flex: '1 1 auto' },
      textarea: {
        fontFamily: MONO, fontSize: '12px', lineHeight: '18px', padding: '8px 10px', minHeight: '180px',
        resize: 'vertical', color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-layer-1)',
        border: '1px solid var(--dsw-alias-border-l1)', borderRadius: '8px', outline: 'none', tabSize: 2,
        boxSizing: 'border-box',
      },
      field: {
        font: 'inherit', fontSize: '12px', lineHeight: '18px', padding: '5px 8px', width: '100%',
        color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-layer-1)',
        border: '1px solid var(--dsw-alias-border-l1)', borderRadius: '7px', outline: 'none',
        boxSizing: 'border-box',
      },
      label: {
        display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '12px', lineHeight: '18px',
        color: 'var(--dsw-alias-label-secondary)',
      },
      foot: {
        display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px 14px',
        borderTop: '1px solid var(--dsw-alias-border-l1)',
      },
      status: {
        flex: '1 1 auto', minWidth: 0, fontSize: '11px', lineHeight: '16px',
        color: 'var(--dsw-alias-label-secondary)',
      },
      error: {
        flex: '1 1 auto', margin: 0, minWidth: 0, fontSize: '11px', lineHeight: '16px',
        color: 'var(--dsw-alias-state-error-primary)', whiteSpace: 'pre-wrap',
      },
      hint: { margin: 0, fontSize: '11px', lineHeight: '16px', color: 'var(--dsw-alias-label-secondary)' },
    }

    /** Call one Host operation and return its payload. */
    async function api(operation, body) {
      const response = await fetch(`${API}${operation}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body ?? {}),
      })
      const data = await response.json().catch(() => ({ ok: false, error: `HTTP ${response.status}` }))
      if (response.ok !== true || data.ok !== true) {
        const error = new Error(data.error ?? `HTTP ${response.status}`)
        error.code = data.code
        throw error
      }
      return data
    }

    /** Component-encode one address segment, keeping `:` literal for drive letters. */
    function encodeSegment(segment) {
      return encodeURIComponent(segment).replace(/%3A/gi, ':')
    }

    /**
     * The `dsh-resource://file/…` address of a path, named by its workspace root
     * when it lies inside it and by its absolute path otherwise.
     */
    function fileAddressFor(sessionId, cwd, path) {
      const normalized = String(path ?? '').replace(/\\/g, '/')
      const root = String(cwd ?? '').replace(/\\/g, '/').replace(/\/+$/, '')
      const absolute = normalized.startsWith('/') || /^[A-Za-z]:\//.test(normalized) || normalized.startsWith('//')
      let relativePath = normalized
      if (absolute && root !== '') {
        if (normalized === root) relativePath = ''
        else if (normalized.startsWith(`${root}/`)) relativePath = normalized.slice(root.length + 1)
      }
      const encodedPath = relativePath.split('/').map(encodeSegment).join('/')
      return `dsh-resource://file/session/${encodeSegment(sessionId)}/${encodedPath}`
    }

    /** The final path segment. */
    function baseName(path) {
      return String(path ?? '').replace(/\\/g, '/').replace(/\/+$/, '').split('/').pop()
    }

    /** Abbreviate a path against the account home. */
    function shorten(path, home) {
      const normalized = String(path ?? '').replace(/\\/g, '/')
      if (normalized === '') return ''
      const root = String(home ?? '').replace(/\\/g, '/').replace(/\/+$/, '')
      if (root !== '' && (normalized === root || normalized.startsWith(`${root}/`))) {
        return `~${normalized.slice(root.length)}`
      }
      return normalized
    }

    /**
     * Shared open state for the composer control and the popover. `dismiss` is
     * the popover's own close: it refuses while the editor holds unsaved text, so
     * the trigger cannot discard a draft.
     */
    function createLauncher() {
      const listeners = new Set()
      const state = { open: false, nonce: 0, sessionId: undefined, cwd: undefined, anchor: null }
      const launcher = {
        state,
        dismiss: null,
        insert: null,
        emit() {
          for (const listener of [...listeners]) listener()
        },
        show(next) {
          Object.assign(state, next)
          state.open = true
          state.nonce += 1
          launcher.emit()
        },
        close() {
          if (!state.open) return
          state.open = false
          launcher.emit()
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
          }
        },
      }
      return launcher
    }

    /** Subscribe one component to the launcher snapshot. */
    function useLauncher(launcher) {
      const [, force] = React.useState(0)
      React.useEffect(() => launcher.subscribe(() => force((value) => value + 1)), [launcher])
      return launcher.state
    }

    /** The control's glyph: a robot head, matching the bundle icon. */
    function RobotGlyph() {
      return h('svg', {
        width: 15, height: 15, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true',
        style: { display: 'block', flex: 'none' },
      },
      h('rect', {
        x: 2.2, y: 5.4, width: 11.6, height: 8, rx: 2.4,
        stroke: 'currentColor', strokeWidth: 1.3,
      }),
      h('path', { d: 'M8 5.4V2.8', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' }),
      h('circle', { cx: 8, cy: 2, r: 1, fill: 'currentColor' }),
      h('circle', { cx: 5.9, cy: 9.2, r: 1, fill: 'currentColor' }),
      h('circle', { cx: 10.1, cy: 9.2, r: 1, fill: 'currentColor' }),
      h('path', { d: 'M6.4 11.2h3.2', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' }))
    }

    /** The refresh glyph; the animation is disabled under reduced motion. */
    function RefreshGlyph(props) {
      const spinning = props?.spin === true
      return h('svg', {
        width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true',
        'data-agent-files-spinning': spinning ? 'true' : undefined,
        style: {
          display: 'block',
          animation: spinning ? 'agent-files-spin 900ms linear infinite' : 'none',
        },
      },
      h('path', {
        d: 'M13.2 8a5.2 5.2 0 1 1-1.6-3.7', stroke: 'currentColor', strokeWidth: 1.4,
        strokeLinecap: 'round', fill: 'none',
      }),
      h('path', {
        d: 'M13.4 2.6v3.2h-3.2', stroke: 'currentColor', strokeWidth: 1.4,
        strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none',
      }))
    }

    return {
      inject: ['slots', 'locale', 'sidebarRight', 'remote', 'remote.skills'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en: EN, it: IT }), 'agent-files: dictionaries')
        const bound = ctx.locale.bind(NS)
        const skills = ctx.remote.skills
        const launcher = createLauncher()
        /** The spin keyframes and the reduced-motion guard, rendered by the card. */
        const KEYFRAMES = [
          '@keyframes agent-files-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}',
          '@media (prefers-reduced-motion: reduce){',
          '[data-agent-files-spinning="true"]{animation:none !important}',
          '}',
        ].join('')

        /** Read the session's skill catalog, optionally waiting for one entry. */
        const readSkills = async (sessionId, expect) => {
          const attempts = expect === undefined ? 1 : POLL_ATTEMPTS
          let items = []
          let error = ''
          for (let index = 0; index < attempts; index += 1) {
            try {
              // The generated Remote answers `{ ok, value }`; tolerate a bare value.
              const result = await skills.list({ sessionId })
              if (result !== null && typeof result === 'object' && result.ok === false) {
                error = String(result.error?.message ?? result.error?.code ?? 'the skill catalog is unavailable')
                break
              }
              const value = result !== null && typeof result === 'object' && result.ok === true
                ? result.value
                : result
              items = Array.isArray(value?.skills) ? value.skills : []
              error = ''
            } catch (caught) {
              error = String(caught?.message ?? caught)
              break
            }
            if (expect === undefined || items.some((skill) => skill.name === expect)) break
            await new Promise((resolve) => {
              window.setTimeout(resolve, POLL_DELAY_MS)
            })
          }
          return { items, error }
        }

        /** The composer control beside Add files. */
        function AgentFilesButton(props) {
          const t = typeof props?.t === 'function' ? props.t : bound
          const useSessions = typeof props?.useSessions === 'function' ? props.useSessions : () => undefined
          const sessionId = props?.sessionId
          const cwd = useSessions((snapshot) => (sessionId === undefined
            ? undefined
            : snapshot?.byId?.[sessionId]?.cwd))
          const state = useLauncher(launcher)
          // The panel lives in the frame-wide overlay, which carries no composer
          // face: the control hands it the input actions it does receive.
          const actionsRef = React.useRef(null)
          actionsRef.current = props !== null && typeof props.inputActions === 'object' ? props.inputActions : null
          React.useEffect(() => {
            const insert = (name) => {
              const actions = actionsRef.current
              if (actions === null || typeof name !== 'string' || name === '') return false
              try {
                const span = actions.captureInsertion()
                return actions.insertText(`/${name} `, span) === true
              } catch {
                return false
              }
            }
            launcher.insert = insert
            return () => {
              if (launcher.insert === insert) launcher.insert = null
            }
          }, [launcher])
          if (sessionId === undefined || cwd === undefined || cwd === '') return null
          const active = state.open && state.sessionId === sessionId
          return h('button', {
            type: 'button',
            'data-agent-files-button': '',
            'aria-haspopup': 'dialog',
            'aria-expanded': active,
            title: t('buttonHint'),
            style: active
              ? { ...styles.button, background: 'var(--dsw-alias-interactive-bg-hover-solid)' }
              : styles.button,
            onClick: (event) => {
              if (active) {
                if (typeof launcher.dismiss === 'function') launcher.dismiss()
                else launcher.close()
                return
              }
              const rect = event.currentTarget.getBoundingClientRect()
              launcher.show({
                sessionId,
                cwd,
                anchor: { left: rect.left, top: rect.top, bottom: rect.bottom },
              })
            },
          }, h(RobotGlyph), h('span', { style: styles.buttonText }, t('button')))
        }

        /** The popover: instruction chain, skills, editor and skill creation. */
        function AgentFilesPanel(props) {
          const t = typeof props?.t === 'function' ? props.t : bound
          const state = useLauncher(launcher)
          const open = state.open
          const cwd = state.cwd
          const sessionId = state.sessionId
          const panelRef = React.useRef(null)
          const textareaRef = React.useRef(null)
          const previousFocus = React.useRef(null)
          const runRef = React.useRef(0)
          const [placement, setPlacement] = React.useState(null)
          const [loading, setLoading] = React.useState(false)
          const [overview, setOverview] = React.useState(null)
          const [error, setError] = React.useState('')
          const [skills, setSkills] = React.useState(null)
          const [skillsError, setSkillsError] = React.useState('')
          const [mode, setMode] = React.useState('list')
          const [editor, setEditor] = React.useState(null)
          const [create, setCreate] = React.useState(null)
          const [status, setStatus] = React.useState('')
          const [highlight, setHighlight] = React.useState('')
          const [showMissing, setShowMissing] = React.useState(null)
          const [confirmReload, setConfirmReload] = React.useState(false)

          /**
           * Re-read both halves. Returns the catalog it fetched so a caller can
           * tell whether a just-created skill is listed yet.
           */
          const load = React.useCallback(async (options = {}) => {
            if (cwd === undefined || sessionId === undefined) return undefined
            const token = runRef.current + 1
            runRef.current = token
            setLoading(true)
            setError('')
            setSkillsError('')
            let catalog
            try {
              const payload = await api('/overview', { cwd })
              if (runRef.current !== token) return undefined
              setOverview(payload.overview)
              catalog = await readSkills(sessionId, options.expect)
              if (runRef.current !== token) return undefined
              setSkills(catalog.items)
              if (catalog.error !== '') setSkillsError(catalog.error)
              return catalog
            } catch (caught) {
              if (runRef.current !== token) return undefined
              setError(t('instructionsError', { error: String(caught?.message ?? caught) }))
              return undefined
            } finally {
              if (runRef.current === token) setLoading(false)
            }
          }, [cwd, sessionId, t])

          // A fresh popover always starts on the list and reloads both halves.
          React.useEffect(() => {
            if (!open) return
            setMode('list')
            setEditor(null)
            setCreate(null)
            setConfirmReload(false)
            setHighlight('')
            setShowMissing(null)
            setStatus('')
            setSkills(null)
            setOverview(null)
            setError('')
            setSkillsError('')
            void load()
          }, [open, state.nonce, load])

          // Anchor the card above the control, below it when there is no room,
          // and follow the viewport while it stays open.
          React.useEffect(() => {
            if (!open) return undefined
            const place = () => {
              const anchor = state.anchor
              if (anchor === undefined || anchor === null) return
              const margin = 12
              const gap = 8
              const width = Math.min(470, window.innerWidth - margin * 2)
              const left = Math.max(margin, Math.min(anchor.left, window.innerWidth - width - margin))
              const above = anchor.top - margin - gap
              const below = window.innerHeight - anchor.bottom - margin - gap
              const preferAbove = above >= 320 || above >= below
              const room = preferAbove ? above : below
              const maxHeight = Math.max(MIN_HEIGHT, Math.min(window.innerHeight * 0.8, room))
              const next = preferAbove
                ? { left, width, bottom: window.innerHeight - anchor.top + gap, maxHeight }
                : { left, width, top: anchor.bottom + gap, maxHeight }
              setPlacement((current) => (current !== null
                && current.left === next.left && current.width === next.width
                && current.maxHeight === next.maxHeight
                && current.top === next.top && current.bottom === next.bottom
                ? current
                : next))
            }
            place()
            window.addEventListener('resize', place)
            window.addEventListener('scroll', place, true)
            const visual = window.visualViewport
            if (visual !== undefined && visual !== null) visual.addEventListener('resize', place)
            return () => {
              window.removeEventListener('resize', place)
              window.removeEventListener('scroll', place, true)
              if (visual !== undefined && visual !== null) visual.removeEventListener('resize', place)
            }
          }, [open, state.anchor, state.nonce])

          const dirty = mode === 'editor' && editor !== null && editor.dirty === true

          // The card takes focus on open and gives it back to the opener on close.
          React.useEffect(() => {
            if (!open) return undefined
            previousFocus.current = document.activeElement
            const timer = window.setTimeout(() => {
              if (panelRef.current !== null && typeof panelRef.current.focus === 'function') {
                panelRef.current.focus()
              }
            }, 0)
            return () => {
              window.clearTimeout(timer)
              const previous = previousFocus.current
              if (previous !== null && previous !== undefined && typeof previous.focus === 'function') {
                try {
                  previous.focus()
                } catch {
                  // The opener is gone.
                }
              }
            }
          }, [open])

          // The editor focuses its textarea as soon as it appears.
          React.useEffect(() => {
            if (mode !== 'editor') return
            if (textareaRef.current !== null && typeof textareaRef.current.focus === 'function') {
              textareaRef.current.focus()
            }
          }, [mode])

          const close = React.useCallback(() => {
            if (dirty) {
              setStatus(t('unsaved'))
              return
            }
            launcher.close()
          }, [dirty, t])

          // The trigger and every other dismiss path share this refusal.
          React.useEffect(() => {
            launcher.dismiss = close
            return () => {
              if (launcher.dismiss === close) launcher.dismiss = null
            }
          }, [close, launcher])

          // Escape steps back one level, keeps focus inside, and outside presses close.
          React.useEffect(() => {
            if (!open) return undefined
            const focusableOf = () => {
              if (panelRef.current === null) return []
              return [...panelRef.current.querySelectorAll(
                'button:not([disabled]), input, select, textarea, [href], [tabindex]:not([tabindex="-1"])',
              )]
            }
            const onKeyDown = (event) => {
              if (event.key === 'Escape') {
                if (dirty) {
                  setStatus(t('unsaved'))
                  return
                }
                if (mode !== 'list') {
                  setMode('list')
                  setEditor(null)
                  setCreate(null)
                  setConfirmReload(false)
                  setStatus('')
                  return
                }
                launcher.close()
                return
              }
              if (event.key !== 'Tab') return
              const focusable = focusableOf()
              if (focusable.length === 0) return
              const first = focusable[0]
              const last = focusable[focusable.length - 1]
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault()
                last.focus()
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault()
                first.focus()
              }
            }
            const onPointerDown = (event) => {
              const target = event.target
              if (panelRef.current !== null && panelRef.current.contains(target)) return
              if (target instanceof Element && target.closest('[data-agent-files-button]') !== null) return
              if (dirty) {
                setStatus(t('unsaved'))
                return
              }
              launcher.close()
            }
            window.addEventListener('keydown', onKeyDown, true)
            document.addEventListener('mousedown', onPointerDown, true)
            return () => {
              window.removeEventListener('keydown', onKeyDown, true)
              document.removeEventListener('mousedown', onPointerDown, true)
            }
          }, [open, mode, dirty, t, launcher])

          const openEditor = async (path) => {
            setStatus('')
            setConfirmReload(false)
            setHighlight('')
            try {
              const payload = await api('/read', { path })
              setEditor({
                path: payload.file.path,
                name: baseName(payload.file.path),
                version: payload.file.version,
                content: payload.file.content,
                dirty: false,
                saving: false,
                error: '',
                conflict: false,
                missing: false,
              })
            } catch (caught) {
              if (caught?.code !== 'missing') {
                setStatus(String(caught?.message ?? caught))
                return
              }
              setEditor({
                path,
                name: baseName(path),
                version: null,
                content: '',
                dirty: false,
                saving: false,
                error: '',
                conflict: false,
                missing: true,
              })
            }
            setMode('editor')
          }

          const saveEditor = async (force) => {
            if (editor === null) return
            const sent = editor.content
            setEditor((current) => (current === null ? current : { ...current, saving: true, error: '' }))
            try {
              const payload = await api('/write', {
                cwd,
                path: editor.path,
                content: sent,
                version: force === true ? null : editor.version,
              })
              setEditor((current) => (current === null ? current : {
                ...current,
                saving: false,
                version: payload.file.version,
                missing: false,
                conflict: false,
                dirty: current.content !== sent,
              }))
              setStatus(t('saved'))
              void load()
            } catch (caught) {
              const code = caught?.code
              setEditor((current) => (current === null ? current : {
                ...current,
                saving: false,
                conflict: code === 'conflict',
                error: code === 'conflict' ? t('conflict') : String(caught?.message ?? caught),
              }))
            }
          }

          const reloadEditor = async () => {
            if (editor === null) return
            setConfirmReload(false)
            try {
              const payload = await api('/read', { path: editor.path })
              setEditor((current) => (current === null ? current : {
                ...current,
                version: payload.file.version,
                content: payload.file.content,
                dirty: false,
                saving: false,
                error: '',
                conflict: false,
                missing: false,
              }))
              setStatus('')
            } catch (caught) {
              setEditor((current) => (current === null ? current : {
                ...current,
                error: String(caught?.message ?? caught),
              }))
            }
          }

          // The `/name` token is a whitespace-bounded gesture the Host resolves
          // anywhere in the sentence, so inserting it at the caret already makes
          // the agent load the skill body.
          const addToPrompt = (name) => {
            if (typeof launcher.insert !== 'function' || launcher.insert(name) !== true) {
              setStatus(t('insertFailed'))
              return
            }
            if (dirty) {
              setStatus(t('added', { name }))
              return
            }
            launcher.close()
          }

          const openResource = (path) => {
            if (sessionId === undefined) return
            try {
              ctx.sidebarRight.openResource(fileAddressFor(sessionId, cwd, path))
            } catch (caught) {
              setStatus(String(caught?.message ?? caught))
            }
          }

          const startCreate = () => {
            if (overview === null) return
            const roots = overview.skillRoots ?? []
            const preferred = roots.find((root) => root.exists === true) ?? roots[0]
            setCreate({
              name: '',
              description: '',
              root: preferred?.source ?? 'project-dsh',
              saving: false,
              error: '',
            })
            setStatus('')
            setMode('create')
          }

          const submitCreate = async () => {
            if (create === null) return
            setCreate((current) => (current === null ? current : { ...current, saving: true, error: '' }))
            let created
            try {
              const payload = await api('/skill', {
                cwd,
                root: create.root,
                name: create.name.trim(),
                description: create.description,
              })
              created = payload.skill
            } catch (caught) {
              setCreate((current) => (current === null ? current : {
                ...current,
                saving: false,
                error: String(caught?.message ?? caught),
              }))
              return
            }
            setCreate(null)
            setMode('list')
            const catalog = await load({ expect: created.name })
            const listed = (catalog?.items ?? []).some((skill) => skill.name === created.name)
            setHighlight(listed ? created.name : '')
            setStatus(t(listed ? 'created' : 'createdWaiting', { name: created.name }))
          }

          if (!open || placement === null) return null

          const home = overview?.home
          const pathLabel = (path) => shorten(path, home)
          const rootLabel = (source) => t(ROOT_LABEL[source] ?? 'rootProjectDsh')

          const present = (overview?.instructions ?? []).filter((file) => file.exists === true)
          const missing = (overview?.instructions ?? []).filter((file) => file.exists !== true
            && (file.atWorkspace === true || file.scope === 'user'))
          const missingOpen = showMissing === null ? present.length === 0 : showMissing

          const instructionRow = (file) => {
            const absent = file.exists !== true
            const badge = file.scope === 'user'
              ? t('badgeUser')
              : file.atWorkspace === true ? t('badgeWorkspace') : t('badgeProject')
            return h('div', { key: file.path, style: styles.row },
              h('div', { style: styles.rowMain },
                h('div', { style: styles.rowTitle },
                  h('span', { style: absent ? { ...styles.rowName, ...styles.rowDim } : styles.rowName }, file.name),
                  h('span', { style: styles.badge }, badge)),
                h('div', { style: styles.rowPath, title: file.path },
                  absent ? `${t('missing')} · ${pathLabel(file.directory)}` : pathLabel(file.directory))),
              h('div', { style: styles.rowActions },
                h('button', {
                  type: 'button',
                  style: absent ? { ...styles.quiet, ...styles.quietDisabled } : styles.quiet,
                  disabled: absent,
                  onClick: () => {
                    openResource(file.path)
                  },
                }, t('open')),
                h('button', {
                  type: 'button',
                  style: styles.quiet,
                  onClick: () => {
                    void openEditor(file.path)
                  },
                }, absent ? t('create') : t('edit'))))
          }

          // What the filesystem holds, marked with what the session catalog lists.
          const catalog = skills
          const listedNames = new Set((catalog ?? []).map((skill) => skill.name))
          const onDisk = overview?.skills ?? []
          // The catalog is the authority on what the session loads, so an absent
          // name only counts against a catalog that actually reported something;
          // an empty or failed catalog leaves the marker undecided.
          const catalogUsable = catalog !== null && catalog.length > 0
          const merged = onDisk.map((row) => ({
            ...row,
            listed: catalogUsable ? listedNames.has(row.name) : undefined,
          }))
          for (const skill of catalog ?? []) {
            if (onDisk.some((row) => row.name === skill.name)) continue
            merged.push({
              name: skill.name,
              path: skill.path,
              description: skill.description,
              source: 'session',
              valid: true,
              listed: true,
            })
          }
          merged.sort((left, right) => left.name.localeCompare(right.name))

          const sourceBadge = (source) => (source === 'project-dsh' || source === 'project-agents'
            ? t('badgeProject')
            : source === 'user-dsh' || source === 'user-agents' ? t('badgeUser') : t('badgeBundled'))

          const skillRows = merged.map((skill) => {
            const path = skill.path
            const insertable = skill.listed !== false && typeof skill.name === 'string' && skill.name !== ''
            const state = skill.listed === true
              ? { text: t('loaded'), color: 'var(--dsw-alias-state-success-primary)' }
              : skill.listed === false
                ? { text: t('notLoaded'), color: 'var(--dsw-alias-state-warn-primary)' }
                : null
            return h('div', {
              key: skill.name,
              style: skill.name === highlight ? { ...styles.row, ...styles.rowHighlight } : styles.row,
            },
            h('div', { style: styles.rowMain },
              h('div', { style: styles.rowTitle },
                h('span', { style: styles.rowName }, skill.name),
                h('span', { style: styles.badge }, sourceBadge(skill.source)),
                skill.valid === false
                  ? h('span', { style: { ...styles.state, color: 'var(--dsw-alias-state-warn-primary)' } }, t('invalidSkill'))
                  : null),
              h('div', { style: styles.rowPath, title: path ?? skill.description },
                path === undefined ? skill.description : pathLabel(path))),
            h('div', { style: styles.rowActions },
              state === null ? null : h('span', { style: { ...styles.state, color: state.color } }, state.text),
              h('button', {
                type: 'button',
                style: insertable ? styles.quiet : { ...styles.quiet, ...styles.quietDisabled },
                disabled: !insertable,
                title: insertable ? t('addToPrompt') : t('notLoadedHint'),
                'aria-label': t('addToPrompt'),
                'data-agent-files-insert': skill.name,
                onClick: () => {
                  if (insertable) addToPrompt(skill.name)
                },
              }, '+'),
              h('button', {
                type: 'button',
                style: path === undefined ? { ...styles.quiet, ...styles.quietDisabled } : styles.quiet,
                disabled: path === undefined,
                onClick: () => {
                  if (path !== undefined) openResource(path)
                },
              }, t('open')),
              h('button', {
                type: 'button',
                style: path === undefined ? { ...styles.quiet, ...styles.quietDisabled } : styles.quiet,
                disabled: path === undefined,
                onClick: () => {
                  if (path !== undefined) void openEditor(path)
                },
              }, t('edit'))))
          })

          const instructionSection = h('div', { key: 'instructions', style: styles.list },
            h('div', { style: styles.sectionHead },
              h('span', { style: styles.sectionTitle }, t('instructions')),
              h('span', { style: styles.sectionCount }, `${present.length}`)),
            overview === null
              ? (error === ''
                ? h('p', { style: styles.hint }, t('loading'))
                : h('p', { style: styles.error, role: 'alert' }, error))
              : present.length === 0 && missing.length === 0
                ? h('p', { style: styles.hint }, t('noInstructions'))
                : h('div', { style: styles.list },
                  present.length === 0 ? null : h('div', { style: styles.list }, present.map(instructionRow)),
                  missing.length === 0
                    ? null
                    : h('div', { key: 'missing', style: styles.list },
                      h('button', {
                        type: 'button',
                        style: styles.disclosure,
                        'aria-expanded': missingOpen,
                        'data-agent-files-missing': '',
                        onClick: () => {
                          setShowMissing(!missingOpen)
                        },
                      }, `${missingOpen ? '▾' : '▸'} ${t('missingSection')} (${missing.length})`),
                      missingOpen ? h('div', { style: styles.list }, missing.map(instructionRow)) : null)))

          const skillSection = h('div', { key: 'skills', style: styles.list },
            h('div', { style: styles.sectionHead },
              h('span', { style: styles.sectionTitle }, t('skills')),
              h('span', { style: styles.sectionCount }, `${merged.length}`),
              h('button', {
                type: 'button',
                style: overview === null ? { ...styles.quiet, ...styles.quietDisabled } : styles.quiet,
                disabled: overview === null,
                onClick: startCreate,
              }, `+ ${t('newSkill')}`)),
            overview === null
              ? (skillsError === ''
                ? h('p', { style: styles.hint }, t('loading'))
                : h('p', { style: styles.error, role: 'alert' }, t('skillsError', { error: skillsError })))
              : h('div', { style: styles.list },
                merged.length === 0
                  ? h('p', { style: styles.hint }, t('noSkills'))
                  : h('div', { style: styles.list }, skillRows),
                skillsError === ''
                  ? null
                  : h('p', { style: styles.error, role: 'alert' }, t('skillsError', { error: skillsError }))))

          let content = null
          if (mode === 'editor' && editor !== null) {
            const back = () => {
              if (dirty) {
                setStatus(t('unsaved'))
                return
              }
              setMode('list')
              setStatus('')
            }
            content = h('div', { key: 'editor', style: styles.body },
              h('div', { style: styles.editor },
                h('div', { style: styles.editorHead },
                  h('button', { type: 'button', style: styles.quiet, onClick: back }, `← ${t('reopen')}`),
                  h('div', { style: { flex: '1 1 auto' } })),
                h('div', { style: styles.editorHeadText },
                  h('span', { style: styles.rowName }, editor.name),
                  h('div', { style: styles.rowPath, title: editor.path }, pathLabel(editor.path))),
                editor.missing === true ? h('p', { style: styles.hint }, t('newFile')) : null,
                h('textarea', {
                  ref: textareaRef,
                  readOnly: editor.saving === true,
                  style: { ...styles.textarea, minHeight: `${Math.max(180, (placement.maxHeight ?? 400) - 210)}px` },
                  value: editor.content,
                  spellCheck: false,
                  'aria-label': editor.name,
                  onChange: (event) => {
                    const value = event.target.value
                    setConfirmReload(false)
                    setEditor((current) => (current === null ? current : { ...current, content: value, dirty: true }))
                  },
                }),
                editor.error === '' ? null : h('p', { style: styles.error, role: 'alert' }, editor.error)))
          } else if (mode === 'create' && create !== null) {
            const selected = (overview?.skillRoots ?? []).find((root) => root.source === create.root)
            content = h('div', { key: 'create', style: styles.body },
              h('p', { style: styles.hint }, t('newSkillLead')),
              h('label', { style: styles.label }, t('nameLabel'),
                h('input', {
                  style: styles.field,
                  value: create.name,
                  placeholder: t('nameHint'),
                  spellCheck: false,
                  autoFocus: true,
                  onChange: (event) => {
                    const value = event.target.value
                    setCreate((current) => (current === null ? current : { ...current, name: value, error: '' }))
                  },
                })),
              h('label', { style: styles.label }, t('descriptionLabel'),
                h('input', {
                  style: styles.field,
                  value: create.description,
                  placeholder: t('descriptionHint'),
                  onChange: (event) => {
                    const value = event.target.value
                    setCreate((current) => (current === null ? current : { ...current, description: value }))
                  },
                })),
              h('label', { style: styles.label }, t('rootLabel'),
                h('select', {
                  style: styles.field,
                  value: create.root,
                  onChange: (event) => {
                    const value = event.target.value
                    setCreate((current) => (current === null ? current : { ...current, root: value }))
                  },
                }, (overview?.skillRoots ?? []).map((root) => h('option', {
                  key: root.source,
                  value: root.source,
                }, `${rootLabel(root.source)}${root.exists === true ? '' : ' (new)'}`)))),
              selected === undefined ? null : h('p', { style: styles.rowPath, title: selected.path }, pathLabel(selected.path)),
              create.error === '' ? null : h('p', { style: styles.error, role: 'alert' }, create.error))
          } else {
            content = h('div', { key: 'list', style: styles.body },
              instructionSection,
              h('div', { style: styles.divider }),
              skillSection,
              overview !== null && error !== ''
                ? h('p', { style: styles.error, role: 'alert' }, error)
                : null)
          }

          const footActions = []
          if (mode === 'editor' && editor !== null) {
            if (editor.conflict === true) {
              footActions.push(h('button', {
                key: 'reload',
                type: 'button',
                style: styles.button2,
                disabled: editor.saving === true,
                onClick: () => {
                  void reloadEditor()
                },
              }, t('reload')))
            } else if (editor.dirty === true) {
              footActions.push(h('button', {
                key: 'discard',
                type: 'button',
                style: styles.button2,
                disabled: editor.saving === true,
                onClick: () => {
                  if (confirmReload) {
                    void reloadEditor()
                    return
                  }
                  setConfirmReload(true)
                },
              }, confirmReload ? t('discardArmed') : t('discard')))
            }
            footActions.push(h('button', {
              key: 'cancel',
              type: 'button',
              style: styles.quiet,
              disabled: editor.saving === true,
              onClick: () => {
                if (dirty) {
                  setStatus(t('unsaved'))
                  return
                }
                setMode('list')
                setStatus('')
              },
            }, t('cancel')))
            footActions.push(h('button', {
              key: 'save',
              type: 'button',
              style: styles.primary,
              disabled: editor.saving === true,
              onClick: () => {
                void saveEditor(editor.conflict === true)
              },
            }, editor.saving === true ? t('saving') : editor.conflict === true ? t('overwrite') : t('save')))
          } else if (mode === 'create' && create !== null) {
            footActions.push(h('button', {
              key: 'cancel',
              type: 'button',
              style: styles.quiet,
              disabled: create.saving === true,
              onClick: () => {
                setMode('list')
                setStatus('')
              },
            }, t('cancel')))
            footActions.push(h('button', {
              key: 'create',
              type: 'button',
              style: styles.primary,
              disabled: create.saving === true || create.name.trim() === '',
              onClick: () => {
                void submitCreate()
              },
            }, create.saving === true ? t('creating') : t('createSkill')))
          }

          const footLeft = dirty ? t('unsaved') : status

          return h('div', {
            ref: panelRef,
            role: 'dialog',
            'aria-label': t('title'),
            'aria-busy': loading,
            tabIndex: -1,
            style: {
              ...styles.panel,
              left: `${placement.left}px`,
              width: `${placement.width}px`,
              bottom: placement.bottom === undefined ? undefined : `${placement.bottom}px`,
              top: placement.top === undefined ? undefined : `${placement.top}px`,
              maxHeight: `${placement.maxHeight}px`,
            },
          },
          h('style', { key: 'agent-files-keyframes' }, KEYFRAMES),
          h('div', { style: styles.head },
            h('div', { style: styles.headText },
              h('span', { style: styles.title }, mode === 'create' ? t('newSkillTitle') : t('title')),
              h('span', { style: styles.subtitle, title: overview?.cwd ?? cwd }, pathLabel(overview?.cwd ?? cwd))),
            h('div', { style: styles.headActions },
              h('button', {
                type: 'button',
                style: styles.iconButton,
                title: t('refreshHint'),
                'aria-label': t('refresh'),
                'data-agent-files-refresh': '',
                onClick: () => {
                  if (loading) return
                  void load()
                },
              }, h(RefreshGlyph, { spin: loading })),
              h('button', {
                type: 'button',
                style: styles.iconButton,
                title: t('close'),
                'aria-label': t('close'),
                onClick: close,
              }, '✕'))),
          content,
          footActions.length === 0 && footLeft === ''
            ? null
            : h('div', { style: styles.foot },
              h('span', { style: styles.status, role: 'status' }, footLeft),
              ...footActions))
        }

        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left',
          id: 'agent-files-button',
          order: 20,
          locale: NS,
        }, AgentFilesButton))

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'agent-files-panel',
          order: 32,
          locale: NS,
        }, AgentFilesPanel))
      },
    }
  },
})
