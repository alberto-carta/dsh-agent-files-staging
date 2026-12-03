/**
 * agent-files — Client half.
 *
 * One compact control in the composer tool row, immediately after the Add
 * files (+) control and the mode chips. It opens a popover listing what the
 * workspace loads: the AGENTS.md chain and the skills of this session. Every
 * row opens in the right sidebar or in a built-in editor that saves through the
 * Host route; the same popover refreshes the catalog and creates a new skill.
 *
 * The Host half owns discovery, confinement and writes; this page only renders
 * and calls it.
 */
window.__ModuleLoader__.load({
  id: '@local/agent-files',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'agent-files'
    const API = '/agent-files/api'
    const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    const POLL_ATTEMPTS = 16
    const POLL_DELAY_MS = 250

    const EN = {
      button: 'Skills',
      buttonHint: 'AGENTS.md files and skills this workspace loads',
      title: 'Agent files',
      subtitle: '{count} instructions · {skills} skills',
      close: 'Close',
      refresh: 'Refresh',
      refreshHint: 'Re-read the files and the skill catalog',
      loading: 'Loading…',
      instructions: 'AGENTS.md',
      instructionsHint: 'What the agent reads as workspace instructions, broad to specific.',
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
      noInstructions: 'No AGENTS.md file is loaded for this workspace yet. Create one below.',
      noSkills: 'This session loads no skills from disk. Add one with New skill.',
      skillsError: 'The skill catalog could not be read: {error}',
      loadError: 'Could not load the agent files: {error}',
      saved: 'Saved',
      saveError: 'Could not save: {error}',
      saving: 'Saving…',
      conflict: 'This file changed on disk after you opened it.',
      overwrite: 'Overwrite anyway',
      reload: 'Reload from disk',
      unsaved: 'Unsaved changes — save or cancel first.',
      save: 'Save',
      cancel: 'Cancel',
      newFile: 'This file does not exist yet; Save creates it.',
      creating: 'Creating…',
      created: 'Created {name}. It appears above once the skill watcher picks it up.',
      newSkillTitle: 'New skill',
      newSkillLead: 'Creates <location>/<name>/SKILL.md with the frontmatter the skill loader needs.',
      nameLabel: 'Name',
      nameHint: 'lowercase-with-hyphens',
      descriptionLabel: 'Description',
      descriptionHint: 'One line the agent uses to decide when to load the skill.',
      rootLabel: 'Location',
      createSkill: 'Create skill',
      reopen: 'All files',
      readonly: 'Bundled skills live inside the app and cannot be saved here.',
    }

    const IT = {
      button: 'Skill',
      buttonHint: 'File AGENTS.md e skill caricate da questo workspace',
      title: 'File degli agenti',
      subtitle: '{count} istruzioni · {skills} skill',
      close: 'Chiudi',
      refresh: 'Aggiorna',
      refreshHint: 'Rilegge i file e il catalogo delle skill',
      loading: 'Caricamento…',
      instructions: 'AGENTS.md',
      instructionsHint: 'Ciò che l\'agente legge come istruzioni del workspace, dal generale allo specifico.',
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
      noInstructions: 'Nessun AGENTS.md è caricato per questo workspace. Creane uno qui sotto.',
      noSkills: 'Questa sessione non carica skill da disco. Aggiungine una con Nuova skill.',
      skillsError: 'Impossibile leggere il catalogo delle skill: {error}',
      loadError: 'Impossibile caricare i file degli agenti: {error}',
      saved: 'Salvato',
      saveError: 'Salvataggio non riuscito: {error}',
      saving: 'Salvataggio…',
      conflict: 'Il file è cambiato su disco dopo l\'apertura.',
      overwrite: 'Sovrascrivi',
      reload: 'Ricarica dal disco',
      unsaved: 'Modifiche non salvate: salva o annulla prima.',
      save: 'Salva',
      cancel: 'Annulla',
      newFile: 'Il file non esiste ancora; Salva lo crea.',
      creating: 'Creazione…',
      created: '{name} creata. Comparirà qui sopra quando il watcher delle skill la rileva.',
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
    }

    const styles = {
      button: {
        display: 'inline-flex', alignItems: 'center', gap: '6px', flex: 'none',
        height: '28px', padding: '0 10px', border: 'none', borderRadius: '999px',
        background: 'var(--dsw-specific-selector)', color: 'var(--dsw-alias-label-primary)',
        cursor: 'pointer', font: 'inherit', fontSize: '12px', lineHeight: '16px', fontWeight: 500,
      },
      buttonText: { pointerEvents: 'none' },
      buttonActive: { outline: '1px solid var(--dsw-alias-border-l2)' },
      panel: {
        position: 'fixed', zIndex: 70, display: 'flex', flexDirection: 'column',
        pointerEvents: 'auto',
        borderRadius: '14px', overflow: 'hidden', outline: 'none',
        border: '1px solid var(--dsw-alias-border-l1)', background: 'var(--dsw-alias-bg-overlay)',
        boxShadow: '0 12px 32px color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent)',
      },
      head: { display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '12px 12px 8px' },
      headText: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flex: '1 1 auto' },
      title: { fontSize: '13px', lineHeight: '18px', fontWeight: 600, color: 'var(--dsw-alias-label-primary)' },
      subtitle: {
        fontSize: '11px', lineHeight: '16px', color: 'var(--dsw-alias-label-secondary)',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      },
      headActions: { display: 'flex', alignItems: 'center', gap: '2px', flex: 'none' },
      iconButton: {
        display: 'grid', placeItems: 'center', width: '24px', height: '24px', padding: 0,
        border: '1px solid transparent', borderRadius: '6px', background: 'transparent',
        color: 'var(--dsw-alias-label-secondary)', cursor: 'pointer', fontSize: '12px', lineHeight: '14px',
      },
      body: { display: 'flex', flexDirection: 'column', gap: '10px', overflow: 'auto', padding: '0 12px 12px' },
      sectionHead: { display: 'flex', alignItems: 'center', gap: '8px', padding: '2px 0' },
      sectionTitle: {
        flex: '1 1 auto', fontFamily: MONO, fontSize: '10px', lineHeight: '16px', fontWeight: 700,
        letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--dsw-alias-label-secondary)',
      },
      sectionNote: { fontSize: '11px', lineHeight: '16px', color: 'var(--dsw-alias-label-secondary)' },
      list: { display: 'flex', flexDirection: 'column', gap: '2px' },
      row: {
        display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 2px', borderRadius: '6px',
      },
      rowMain: { display: 'flex', flexDirection: 'column', gap: '1px', minWidth: 0, flex: '1 1 auto' },
      rowTitle: { display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 },
      rowName: {
        fontFamily: MONO, fontSize: '12px', lineHeight: '18px', color: 'var(--dsw-alias-label-primary)',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      },
      rowPath: {
        fontSize: '10px', lineHeight: '14px', color: 'var(--dsw-alias-label-secondary)',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      },
      rowDim: { color: 'var(--dsw-alias-label-dimmed)' },
      badge: {
        flex: 'none', fontSize: '9px', lineHeight: '14px', fontWeight: 600, letterSpacing: '0.3px',
        textTransform: 'uppercase', padding: '0 5px', borderRadius: '999px',
        border: '1px solid var(--dsw-alias-border-l1)', color: 'var(--dsw-alias-label-secondary)',
      },
      rowActions: { display: 'flex', alignItems: 'center', gap: '2px', flex: 'none' },
      quiet: {
        font: 'inherit', fontSize: '11px', lineHeight: '16px', padding: '2px 7px', borderRadius: '6px',
        cursor: 'pointer', color: 'var(--dsw-alias-label-secondary)', background: 'transparent',
        border: '1px solid transparent',
      },
      quietDisabled: { cursor: 'default', color: 'var(--dsw-alias-label-dimmed)' },
      primary: {
        font: 'inherit', fontSize: '11px', lineHeight: '16px', padding: '3px 10px', borderRadius: '6px',
        cursor: 'pointer', color: 'var(--dsw-alias-label-primary-foreground)',
        background: 'var(--dsw-alias-brand-primary)', border: '1px solid transparent',
      },
      button2: {
        font: 'inherit', fontSize: '11px', lineHeight: '16px', padding: '3px 10px', borderRadius: '6px',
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
      },
      field: {
        font: 'inherit', fontSize: '12px', lineHeight: '18px', padding: '5px 8px', width: '100%',
        color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-layer-1)',
        border: '1px solid var(--dsw-alias-border-l1)', borderRadius: '7px', outline: 'none',
        boxSizing: 'border-box',
      },
      label: {
        display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '11px', lineHeight: '16px',
        color: 'var(--dsw-alias-label-secondary)',
      },
      foot: {
        display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px 12px',
        borderTop: '1px solid var(--dsw-alias-border-l1)',
      },
      status: {
        flex: '1 1 auto', minWidth: 0, fontSize: '11px', lineHeight: '16px',
        color: 'var(--dsw-alias-label-secondary)', overflow: 'hidden', textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      },
      error: {
        flex: '1 1 auto', minWidth: 0, fontSize: '11px', lineHeight: '16px',
        color: 'var(--dsw-alias-state-error-primary)',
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
      return String(path ?? '').replace(/\\/g, '/').replace(/\/+$/, '').split('/').pop() ?? ''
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

    /** Shared open state for the composer control and the popover. */
    function createLauncher() {
      const listeners = new Set()
      const state = {
        open: false,
        nonce: 0,
        sessionId: undefined,
        cwd: undefined,
        anchor: null,
      }
      const emit = () => {
        for (const listener of [...listeners]) listener()
      }
      return {
        state,
        show(next) {
          Object.assign(state, next)
          state.open = true
          state.nonce += 1
          emit()
        },
        toggle(next) {
          if (state.open && state.sessionId === next.sessionId) state.open = false
          else {
            Object.assign(state, next)
            state.open = true
          }
          state.nonce += 1
          emit()
        },
        close() {
          if (!state.open) return
          state.open = false
          emit()
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
          }
        },
      }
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

    /** The refresh glyph. */
    function RefreshGlyph(props) {
      return h('svg', {
        width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true',
        style: {
          display: 'block',
          animation: props?.spin === true ? 'agent-files-spin 900ms linear infinite' : 'none',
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

        /** The spin keyframes, rendered as a component-owned element. */
        const KEYFRAMES = '@keyframes agent-files-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}'

        /** Read the session's skill catalog, optionally waiting for one entry. */
        const readSkills = async (sessionId, expect) => {
          const attempts = expect === undefined ? 1 : POLL_ATTEMPTS
          let items = []
          let error = ''
          for (let index = 0; index < attempts; index += 1) {
            try {
              const value = await skills.list({ sessionId })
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
          if (sessionId === undefined || cwd === undefined || cwd === '') return null
          const active = state.open && state.sessionId === sessionId
          return h('button', {
            type: 'button',
            'data-agent-files-button': '',
            'aria-haspopup': 'dialog',
            'aria-expanded': active,
            title: t('buttonHint'),
            style: active
              ? { ...styles.button, ...styles.buttonActive, background: 'var(--dsw-alias-interactive-bg-hover-solid)' }
              : styles.button,
            onClick: (event) => {
              const rect = event.currentTarget.getBoundingClientRect()
              launcher.toggle({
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
          const runRef = React.useRef(0)

          const load = React.useCallback(async (options = {}) => {
            if (cwd === undefined || sessionId === undefined) return
            const token = runRef.current + 1
            runRef.current = token
            setLoading(true)
            setError('')
            setSkillsError('')
            try {
              const payload = await api('/overview', { cwd })
              if (runRef.current !== token) return
              setOverview(payload.overview)
              const catalog = await readSkills(sessionId, options.expect)
              if (runRef.current !== token) return
              setSkills(catalog.items)
              if (catalog.error !== '') setSkillsError(catalog.error)
            } catch (caught) {
              if (runRef.current !== token) return
              setError(t('loadError', { error: String(caught?.message ?? caught) }))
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
            setStatus('')
            setSkills(null)
            setOverview(null)
            setError('')
            setSkillsError('')
            void load()
          }, [open, state.nonce, load])

          // Anchor the card above the control that opened it.
          React.useEffect(() => {
            if (!open) return undefined
            const place = () => {
              const anchor = state.anchor
              if (anchor === undefined || anchor === null) return
              const width = Math.min(470, window.innerWidth - 24)
              const left = Math.max(12, Math.min(anchor.left, window.innerWidth - width - 12))
              const room = anchor.top - 16
              const maxHeight = Math.max(220, Math.min(window.innerHeight * 0.7, room))
              setPlacement({
                left,
                width,
                bottom: window.innerHeight - anchor.top + 8,
                maxHeight,
              })
            }
            place()
            window.addEventListener('resize', place)
            return () => window.removeEventListener('resize', place)
          }, [open, state.anchor, state.nonce])

          const dirty = mode === 'editor' && editor !== null && editor.dirty === true

          // The card takes focus on open and gives it back to the opener on close.
          const previousFocus = React.useRef(null)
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
          const textareaRef = React.useRef(null)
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

          // Escape steps back one level; an outside press closes the card.
          React.useEffect(() => {
            if (!open) return undefined
            const onKeyDown = (event) => {
              if (event.key !== 'Escape') return
              if (dirty) {
                setStatus(t('unsaved'))
                return
              }
              if (mode !== 'list') {
                setMode('list')
                setEditor(null)
                setCreate(null)
                setStatus('')
                return
              }
              launcher.close()
            }
            const onPointerDown = (event) => {
              const target = event.target
              if (panelRef.current !== null && panelRef.current.contains(target)) return
              if (target instanceof Element && target.closest('[data-agent-files-button]') !== null) return
              if (dirty) return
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
              if (caught?.code === 'missing') {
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
              } else {
                setStatus(String(caught?.message ?? caught))
                return
              }
            }
            setMode('editor')
          }

          const saveEditor = async (force) => {
            if (editor === null) return
            setEditor((current) => (current === null ? current : { ...current, saving: true, error: '' }))
            try {
              const payload = await api('/write', {
                cwd,
                path: editor.path,
                content: editor.content,
                version: force === true ? null : editor.version,
              })
              setEditor((current) => (current === null ? current : {
                ...current,
                saving: false,
                version: payload.file.version,
                dirty: false,
                missing: false,
                conflict: false,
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
            try {
              const payload = await api('/read', { path: editor.path })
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
              setStatus('')
            } catch (caught) {
              setEditor((current) => (current === null ? current : {
                ...current,
                error: String(caught?.message ?? caught),
              }))
            }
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
            const roots = overview?.skillRoots ?? []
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
            try {
              const payload = await api('/skill', {
                cwd,
                root: create.root,
                name: create.name.trim(),
                description: create.description,
              })
              setCreate(null)
              setMode('list')
              await load({ expect: payload.skill.name })
              setStatus(t('created', { name: payload.skill.name }))
              await openEditor(payload.skill.path)
              setStatus(t('created', { name: payload.skill.name }))
            } catch (caught) {
              setCreate((current) => (current === null ? current : {
                ...current,
                saving: false,
                error: String(caught?.message ?? caught),
              }))
            }
          }

          if (!open || placement === null) return null

          const home = overview?.home
          const subtitle = overview === null
            ? shorten(cwd, home)
            : t('subtitle', {
              count: overview.instructions.filter((file) => file.exists === true).length,
              skills: (skills ?? []).length,
            })
          const pathLabel = (path) => shorten(path, home)

          const instructions = (overview?.instructions ?? [])
            .filter((file) => file.exists === true || file.atWorkspace === true)

          const instructionRows = instructions.map((file) => {
            const missing = file.exists !== true
            const badge = file.scope === 'user'
              ? t('badgeUser')
              : file.atWorkspace === true ? t('badgeWorkspace') : t('badgeProject')
            return h('div', { key: file.path, style: styles.row },
              h('div', { style: styles.rowMain },
                h('div', { style: styles.rowTitle },
                  h('span', { style: missing ? { ...styles.rowName, ...styles.rowDim } : styles.rowName }, file.name),
                  h('span', { style: styles.badge }, badge)),
                h('div', { style: styles.rowPath, title: file.path },
                  missing ? t('missing') : pathLabel(file.directory))),
              h('div', { style: styles.rowActions },
                h('button', {
                  type: 'button',
                  style: missing ? { ...styles.quiet, ...styles.quietDisabled } : styles.quiet,
                  disabled: missing,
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
                }, missing ? t('create') : t('edit'))))
          })

          const skillRows = (skills ?? []).map((skill) => {
            const path = skill.path
            const projectRoot = String(overview?.projectRoot ?? '').replace(/\\/g, '/')
            const normalized = String(path ?? '').replace(/\\/g, '/')
            const badge = path === undefined
              ? t('badgeBundled')
              : projectRoot !== '' && normalized.startsWith(`${projectRoot}/`) ? t('badgeProject') : t('badgeUser')
            return h('div', { key: skill.name, style: styles.row },
              h('div', { style: styles.rowMain },
                h('div', { style: styles.rowTitle },
                  h('span', { style: styles.rowName }, skill.name),
                  h('span', { style: styles.badge }, badge)),
                h('div', { style: styles.rowPath, title: path ?? skill.description },
                  path === undefined ? skill.description : pathLabel(path))),
              h('div', { style: styles.rowActions },
                h('button', {
                  type: 'button',
                  style: path === undefined ? { ...styles.quiet, ...styles.quietDisabled } : styles.quiet,
                  disabled: path === undefined,
                  title: path === undefined ? t('readonly') : t('open'),
                  onClick: () => {
                    if (path !== undefined) openResource(path)
                  },
                }, t('open')),
                h('button', {
                  type: 'button',
                  style: path === undefined ? { ...styles.quiet, ...styles.quietDisabled } : styles.quiet,
                  disabled: path === undefined,
                  title: path === undefined ? t('readonly') : t('edit'),
                  onClick: () => {
                    if (path !== undefined) void openEditor(path)
                  },
                }, t('edit'))))
          })

          let content = null
          if (mode === 'editor' && editor !== null) {
            content = h('div', { style: styles.editor },
              h('div', { style: styles.editorHead },
                h('button', {
                  type: 'button',
                  style: styles.quiet,
                  onClick: () => {
                    if (dirty) {
                      setStatus(t('unsaved'))
                      return
                    }
                    setMode('list')
                    setStatus('')
                  },
                }, `← ${t('reopen')}`),
                h('div', { style: { flex: '1 1 auto' } })),
              h('div', { style: styles.editorHeadText },
                h('span', { style: styles.rowName }, editor.name),
                h('div', { style: styles.rowPath, title: editor.path }, pathLabel(editor.path))),
              editor.missing === true ? h('p', { style: styles.hint }, t('newFile')) : null,
              h('textarea', {
                ref: textareaRef,
                style: { ...styles.textarea, minHeight: `${Math.max(180, (placement.maxHeight ?? 400) - 190)}px` },
                value: editor.content,
                spellCheck: false,
                'aria-label': editor.name,
                onChange: (event) => {
                  const value = event.target.value
                  setEditor((current) => (current === null ? current : { ...current, content: value, dirty: true }))
                },
              }),
              editor.error === '' ? null : h('p', { style: styles.hint, role: 'alert' }, editor.error))
            content = h('div', { style: styles.body, key: 'editor' }, content)
          } else if (mode === 'create' && create !== null) {
            const selected = (overview?.skillRoots ?? []).find((root) => root.source === create.root)
            content = h('div', { style: styles.body },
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
                    setCreate((current) => (current === null ? current : { ...current, name: value }))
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
                }, `${root.label}${root.exists === true ? '' : ' (new)'}`)))),
              selected === undefined ? null : h('p', { style: styles.rowPath, title: selected.path }, pathLabel(selected.path)),
              create.error === '' ? null : h('p', { style: styles.hint, role: 'alert' }, create.error))
          } else {
            const instructionSection = h('div', { key: 'instructions', style: styles.list },
              h('div', { style: styles.sectionHead },
                h('span', { style: styles.sectionTitle }, t('instructions')),
                h('span', { style: styles.sectionNote }, t('instructionsHint'))),
              instructions.length === 0
                ? h('p', { style: styles.hint }, t('noInstructions'))
                : h('div', { style: styles.list }, instructionRows))

            const skillSection = h('div', { key: 'skills', style: styles.list },
              h('div', { style: styles.sectionHead },
                h('span', { style: styles.sectionTitle }, t('skills')),
                h('button', {
                  type: 'button',
                  style: styles.quiet,
                  onClick: startCreate,
                }, `+ ${t('newSkill')}`)),
              skills === null
                ? (skillsError === ''
                  ? h('p', { style: styles.hint }, t('loading'))
                  : h('p', { style: styles.hint, role: 'alert' }, t('skillsError', { error: skillsError })))
                : skillRows.length === 0
                  ? h('p', { style: styles.hint }, t('noSkills'))
                  : h('div', { style: styles.list }, skillRows),
              skillsError === '' ? null : h('p', { style: styles.hint, role: 'alert' }, t('skillsError', { error: skillsError })))

            content = h('div', { style: styles.body },
              instructionSection,
              h('div', { style: styles.divider }),
              skillSection,
              error === '' ? null : h('p', { style: styles.hint, role: 'alert' }, error))
          }

          const footLeft = dirty ? t('unsaved') : status
          const footActions = mode === 'editor' && editor !== null
            ? [
                editor.conflict === true
                  ? h('button', {
                    key: 'reload',
                    type: 'button',
                    style: styles.button2,
                    disabled: editor.saving === true,
                    onClick: () => {
                      void reloadEditor()
                    },
                  }, t('reload'))
                  : null,
                h('button', {
                  key: 'cancel',
                  type: 'button',
                  style: styles.quiet,
                  disabled: editor.saving === true,
                  onClick: () => {
                    if (editor.dirty) {
                      setStatus(t('unsaved'))
                      return
                    }
                    setMode('list')
                    setStatus('')
                  },
                }, t('cancel')),
                h('button', {
                  key: 'save',
                  type: 'button',
                  style: styles.primary,
                  disabled: editor.saving === true,
                  onClick: () => {
                    void saveEditor(editor.conflict === true)
                  },
                }, editor.saving === true ? t('saving') : editor.conflict === true ? t('overwrite') : t('save')),
              ]
            : mode === 'create' && create !== null
              ? [
                  h('button', {
                    key: 'cancel',
                    type: 'button',
                    style: styles.quiet,
                    disabled: create.saving === true,
                    onClick: () => {
                      setMode('list')
                      setStatus('')
                    },
                  }, t('cancel')),
                  h('button', {
                    key: 'create',
                    type: 'button',
                    style: styles.primary,
                    disabled: create.saving === true || create.name.trim() === '',
                    onClick: () => {
                      void submitCreate()
                    },
                  }, create.saving === true ? t('creating') : t('createSkill')),
                ]
              : []

          return h('div', {
            ref: panelRef,
            role: 'dialog',
            'aria-label': t('title'),
            tabIndex: -1,
            style: {
              ...styles.panel,
              left: `${placement.left}px`,
              width: `${placement.width}px`,
              bottom: `${placement.bottom}px`,
              maxHeight: `${placement.maxHeight}px`,
            },
            onMouseDown: (event) => {
              if (event.target === event.currentTarget) event.preventDefault()
            },
          },
          h('style', { key: 'agent-files-keyframes' }, KEYFRAMES),
          h('div', { style: styles.head },
            h('div', { style: styles.headText },
              h('span', { style: styles.title }, mode === 'create' ? t('newSkillTitle') : t('title')),
              h('span', { style: styles.subtitle, title: overview?.cwd ?? cwd }, subtitle)),
            h('div', { style: styles.headActions },
              h('button', {
                type: 'button',
                style: styles.iconButton,
                title: t('refreshHint'),
                'aria-label': t('refresh'),
                'data-agent-files-refresh': '',
                disabled: loading,
                onClick: () => {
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
              h('span', { style: styles.status, role: 'status', title: footLeft }, footLeft),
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
