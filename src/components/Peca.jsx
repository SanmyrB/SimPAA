import { useLayoutEffect, useRef } from "react";
import { DESENHOS } from "../usina/desenhos";

/** Desenho de um equipamento, enquadrado pelo próprio traço. */
export default function Peca({ id }) {
  const svg = useRef(null);
  useLayoutEffect(() => {
    const { x, y, width, height } = svg.current.getBBox();
    svg.current.setAttribute(
      "viewBox",
      `${x - 3} ${y - 3} ${width + 6} ${height + 6}`,
    );
  }, [id]);
  return (
    <svg
      ref={svg}
      className="desenho"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: DESENHOS[id] }}
    />
  );
}
