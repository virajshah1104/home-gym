import { Card } from '../../ui/Card.tsx'
import { Screen } from '../../ui/Screen.tsx'

export function TodayScreen() {
  return (
    <Screen title="Today">
      <Card title="No workout yet">
        Your next session will appear here, one exercise at a time. Planning arrives in
        Phase 1 and logging in Phase 2.
      </Card>
    </Screen>
  )
}
