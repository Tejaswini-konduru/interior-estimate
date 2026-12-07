import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { useAutosaveText } from '../hooks/useAutosaveText'
import { isEditedScope } from '../lib/scope'
import { getOriginalScope, getStandardScope, saveStandardScope } from '../lib/settings'
import { Header } from '../components/Header'
import { ScopeTextEditor } from '../components/ScopeTextEditor'

function Inner({ initial, original }: { initial: string; original: string }) {
  const navigate = useNavigate()
  const { text, setText, flush } = useAutosaveText(initial, saveStandardScope)
  const edited = isEditedScope(text, original)
  return (
    <div className="app-frame">
      <Header
        title="Standard scope of work"
        back="/settings"
        right={<span className={edited ? 'rounded bg-gold px-1.5 py-0.5 text-[11px] font-medium text-on-gold' : ''}>{edited ? 'Edited' : '✓ Original'}</span>}
      />
      <p className="px-4 pt-3 text-xs text-muted">
        The text every <b className="text-fg">new</b> estimate starts with. Estimates you already made keep their own copy, so old quotes never change.
      </p>
      <ScopeTextEditor
        value={text}
        onChange={setText}
        onReset={() => setText(original)}
        resetMessage="The standard text will go back to the original template wording. Estimates you already made are not changed."
        footer={
          <button
            className="btn-primary flex-1"
            onClick={async () => {
              await flush()
              navigate('/settings')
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
  const initial = useLiveQuery(async () => ({ text: await getStandardScope(), original: await getOriginalScope() }), [])
  return initial ? <Inner initial={initial.text} original={initial.original} /> : null
}
