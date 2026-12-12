import { useState } from 'react';
import { Button } from '@/shared/ui';
import { BellIcon, BellOffIcon } from '@/shared/ui/icons';
import { isSoundEnabled, playAlarm, setSoundEnabled } from './alarmSound';

export function SoundToggle() {
  const [on, setOn] = useState(isSoundEnabled);
  const toggle = () => {
    setSoundEnabled(!on);
    setOn(!on);
    if (!on) playAlarm();
  };
  return (
    <Button
      variant="ghost"
      size="small"
      onClick={toggle}
      aria-pressed={on}
      aria-label="Звуковой сигнал при аварии"
      title={on ? 'Звук аварии включён' : 'Звук аварии выключен'}
    >
      {on ? <BellIcon /> : <BellOffIcon />}
    </Button>
  );
}
