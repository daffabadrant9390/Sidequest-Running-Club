import { useEffect, useState } from "react";

/** Returns the value only after it has stopped changing for the given time, for search boxes. */
export function useDebouncedValue<Value>(value: Value, delayInMilliseconds: number): Value {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timerId = setTimeout(() => setDebouncedValue(value), delayInMilliseconds);
    return () => clearTimeout(timerId);
  }, [value, delayInMilliseconds]);

  return debouncedValue;
}
