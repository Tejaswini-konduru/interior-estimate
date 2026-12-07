import { useState } from 'react'
import type { Estimate } from '../types'
import { buildBaseName } from '../lib/format'
import { Sheet } from './Sheet'

interface Props {
  estimate: Estimate
  onSave: (next: Estimate) => void
  onClose: () => void
}

/** Edit customer, project, house no, block/address and date of a saved estimate. */
export function EditDetailsSheet({ estimate, onSave, onClose }: Props) {
  const [customerName, setCustomerName] = useState(estimate.customerName)
  const [projectName, setProjectName] = useState(estimate.projectName)
  const [houseNo, setHouseNo] = useState(estimate.houseNo)
  const [blockOrAddress, setBlockOrAddress] = useState(estimate.blockOrAddress ?? '')
  const [date, setDate] = useState(estimate.date)
  const [tried, setTried] = useState(false)

  const missing = !customerName.trim() || !projectName.trim() || !houseNo.trim()
  const villa = estimate.propertyType === 'villa'
  const commercial = estimate.propertyType === 'commercial'

  const save = () => {
    setTried(true)
    if (missing) return
    onSave({
      ...estimate,
      customerName: customerName.trim(),
      projectName: projectName.trim(),
      houseNo: houseNo.trim(),
      blockOrAddress: blockOrAddress.trim() || undefined,
      date,
    })
  }

  const label = (text: string, required = false) => (
    <span className="mb-1 block text-xs text-muted">
      {text} {required ? <b className="text-danger">*</b> : null}
    </span>
  )
  const err = (v: string) => (tried && !v.trim() ? 'border-danger' : '')

  return (
    <Sheet title="Edit details" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <label>
          {label('Customer name', true)}
          <input className={`field ${err(customerName)}`} value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
        </label>
        <label>
          {label('Project name', true)}
          <input className={`field ${err(projectName)}`} value={projectName} onChange={(e) => setProjectName(e.target.value)} />
        </label>
        <div className="flex gap-3">
          <label className="flex-1">
            {label(commercial ? 'Shop or office no' : 'House or flat no', true)}
            <input className={`field ${err(houseNo)}`} value={houseNo} onChange={(e) => setHouseNo(e.target.value)} />
          </label>
          <label className="flex-1">
            {label(commercial ? 'Building or address' : villa ? 'Address' : 'Block or tower')}
            <input className="field" value={blockOrAddress} onChange={(e) => setBlockOrAddress(e.target.value)} />
          </label>
        </div>
        <label>
          {label('Date')}
          <input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        {tried && missing ? <p className="text-xs text-danger">Customer name, project name and house number are required.</p> : null}
        <p className="break-all text-[11px] text-muted">
          PDF file name: {buildBaseName({ customerName, projectName, houseNo }) || '…'}.pdf
        </p>
        <div className="mt-1 flex flex-col gap-2">
          <button className="btn-primary" onClick={save}>
            Save details
          </button>
          <button className="btn-outline" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </Sheet>
  )
}
