import { useState } from 'react';
import { Button } from '@/shared/ui';
import { isSoundEnabled, playAlarm, setSoundEnabled } from './alarmSound';

export function SoundToggle() {
  const [on, setOn] = useState(isSoundEnabled);
  const toggle = () => {
    setSoundEnabled(!on);
    setOn(!on);
    if (!on) playAlarm();
  };
  return (
    <Button variant="ghost" size="small" onClick={toggle} aria-pressed={on} title="Звуковой сигнал при аварии">
      {on ? '🔔 Звук' : '🔕 Звук'}
    </Button>
  );
}
