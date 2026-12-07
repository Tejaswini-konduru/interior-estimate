import { useNavigate, useParams } from 'react-router-dom'
import { updateEstimate } from '../db'
import { useAutosaveText } from '../hooks/useAutosaveText'
import { DEFAULT_SCOPE_TEXT, isEditedScope } from '../lib/scope'
import { useStandardScope } from '../lib/settings'
import type { Estimate } from '../types'
import { EstimateShell } from '../components/EstimateShell'
import { Header } from '../components/Header'
import { ScopeTextEditor } from '../components/ScopeTextEditor'

function EditorInner({ e, standard }: { e: Estimate; standard: string }) {
  const navigate = useNavigate()
  const { text, setText, flush } = useAutosaveText(e.scopeText ?? DEFAULT_SCOPE_TEXT, (t) =>
    updateEstimate(e.id, (cur) => ({ ...cur, scopeText: t })),
  )
  const edited = isEditedScope(text, standard)
  const go = async (to: string) => {
    await flush()
    navigate(to)
  }

  return (
    <div className="app-frame">
      <Header
        title="Scope of work"
        back={`/estimate/${e.id}/summary`}
        right={<span className={edited ? 'rounded bg-gold px-1.5 py-0.5 text-[11px] font-medium text-on-gold' : ''}>{edited ? 'Edited' : '✓ Saved'}</span>}
      />
      <p className="px-4 pt-3 text-xs text-muted">
        For this estimate only: {e.customerName} · {e.houseNo}. Just type; changes save automatically.
      </p>
      <ScopeTextEditor
        value={text}
        onChange={setText}
        onReset={() => setText(standard)}
        resetMessage="Your changes to this estimate's scope of work will be replaced by the standard text."
        footer={
          <>
            <button className="btn-outline flex-1" onClick={() => go(`/estimate/${e.id}/preview`)}>
              Preview PDF
            </button>
            <button className="btn-primary flex-1" onClick={() => go(`/estimate/${e.id}/summary`)}>
              Done
            </button>
          </>
        }
      />
    </div>
  )
}

export default function ScopeEditor() {
  const { id } = useParams()
  const standard = useStandardScope()
  return <EstimateShell id={id!}>{(e) => (standard === undefined ? null : <EditorInner e={e} standard={standard} />)}</EstimateShell>
}
