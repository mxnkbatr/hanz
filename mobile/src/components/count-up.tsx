import { useEffect, useRef, useState, type ComponentProps } from "react";
import { useReducedMotion } from "react-native-reanimated";

import { Txt } from "./ui";

/**
 * Text whose first number counts up from 0 (1.2 s, ease-out) when it first appears,
 * e.g. "★ 12" or "300+". Later changes count from the old value. With Reduce Motion
 * on, the number is shown as is.
 */
export function CountUp({ text, ms = 1200, ...rest }: { text: string; ms?: number } & Omit<ComponentProps<typeof Txt>, "children">) {
  const reduce = useReducedMotion();
  const m = text.match(/\d+(?:[  ]\d{3})*/);
  const to = m ? Number(m[0].replace(/[  ]/g, "")) : 0;
  const [n, setN] = useState(reduce ? to : 0);
  const from = useRef(reduce ? to : 0);

  useEffect(() => {
    if (!m || reduce) {
      from.current = to;
      return;
    }
    const a = from.current;
    let raf = 0;
    let start = 0;
    const step = (now: number) => {
      if (!start) start = now;
      const p = Math.min(1, (now - start) / ms);
      const v = Math.round(a + (to - a) * (1 - Math.pow(1 - p, 3)));
      setN(v);
      if (p < 1) raf = requestAnimationFrame(step);
      else from.current = to;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, ms, reduce]);

  const shown = m ? text.replace(m[0], String(reduce ? to : n)) : text;
  return <Txt {...rest}>{shown}</Txt>;
}
