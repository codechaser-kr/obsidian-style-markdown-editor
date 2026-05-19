import { appendPath, createSvgIconElement } from "./createSvgIconElement";

function createRightTriangleIconElement() {
  return createSvgIconElement(
    {
      className: "svg-icon right-triangle",
      height: 24,
      width: 24,
    },
    (svg) => {
      appendPath(svg, "M3 8L12 17L21 8");
    },
  );
}

export { createRightTriangleIconElement };
