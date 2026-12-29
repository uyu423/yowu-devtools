import { useState } from 'react';
import { formatTime } from '../constants';

/** Editable text of a time field. A changed time replaces the text. */
export function useTimeText(time: number) {
  const [text, setText] = useState(() => formatTime(time));
  const [shownTime, setShownTime] = useState(time);
  // Object.is, because a duration can be NaN
  if (!Object.is(shownTime, time)) {
    setShownTime(time);
    setText(formatTime(time));
  }
  return [text, setText] as const;
}
