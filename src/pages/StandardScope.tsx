import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { useAutosaveText } from '../hooks/useAutosaveText'
import { DEFAULT_SCOPE_TEXT, isEditedScope } from '../lib/scope'
import { getStandardScope, saveStandardScope } from '../lib/settings'
import { Header } from '../components/Header'
import { ScopeTextEditor } from '../components/ScopeTextEditor'

function Inner({ initial }: { initial: string }) {
  const navigate = useNavigate()
  const { text, setText, flush } = useAutosaveText(initial, saveStandardScope)
  const edited = isEditedScope(text, DEFAULT_SCOPE_TEXT)
  return (
    <div className="app-frame">
      <Header
        title="Standard scope of work"
        back="/"
        right={<span className={edited ? 'rounded bg-gold px-1.5 py-0.5 text-[11px] font-medium text-ink' : ''}>{edited ? 'Edited' : '✓ Original'}</span>}
      />
      <p className="px-4 pt-3 text-xs text-muted">
        The text every <b className="text-fg">new</b> estimate starts with. Estimates you already made keep their own copy, so old quotes never change.
      </p>
      <ScopeTextEditor
        value={text}
        onChange={setText}
        onReset={() => setText(DEFAULT_SCOPE_TEXT)}
        resetMessage="The standard text will go back to the original Janvi wording. Estimates you already made are not changed."
        footer={
          <button
            className="btn-primary flex-1"
            onClick={async () => {
              await flush()
              navigate('/')
            }}
          >
            Done
          </button>
        }
      />
    </div>
  )
}

export default function StandardScope() {
  // Load once, then the editor owns the text.
  const initial = useLiveQuery(async () => ({ text: await getStandardScope() }), [])
  return initial ? <Inner initial={initial.text} /> : null
}
