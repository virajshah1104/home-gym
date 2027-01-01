import { useState } from 'react'
import { Chips } from '../../ui/Chips.tsx'
import { Screen } from '../../ui/Screen.tsx'
import { TipCard } from '../../ui/TipCard.tsx'
import { BodyTab } from './BodyTab.tsx'
import { HistoryTab } from './HistoryTab.tsx'
import { OverviewTab } from './OverviewTab.tsx'
import { RecordsTab } from './RecordsTab.tsx'

const tabs = {
  overview: OverviewTab,
  history: HistoryTab,
  records: RecordsTab,
  body: BodyTab,
}
type Tab = keyof typeof tabs

const tabLabels: Record<Tab, string> = {
  overview: 'Overview',
  history: 'History',
  records: 'Records',
  body: 'Body',
}

export function ProgressScreen() {
  const [tab, setTab] = useState<Tab>('overview')
  const Content = tabs[tab]

  return (
    <Screen title="Progress">
      <TipCard id="progress" />
      <Chips
        segmented
        hideLabel
        label="View"
        options={(Object.keys(tabs) as Tab[]).map((value) => ({
          value,
          label: tabLabels[value],
        }))}
        value={tab}
        onChange={setTab}
      />
      <Content />
    </Screen>
  )
}
