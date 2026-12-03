import { Navigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { getEstimate } from '../db'
import { resumePath } from '../lib/resume'
import { EstimateShell } from '../components/EstimateShell'

/** Opening a Final estimate goes straight to its summary without the "edit?" prompt. */
export default function EstimateRouter() {
  const { id } = useParams()
  const e = useLiveQuery(async () => (id ? ((await getEstimate(id)) ?? null) : null), [id])
  if (e === undefined) return null
  if (e === null) return <EstimateShell id={id!}>{() => null}</EstimateShell>
  return <Navigate to={resumePath(e)} replace />
}
