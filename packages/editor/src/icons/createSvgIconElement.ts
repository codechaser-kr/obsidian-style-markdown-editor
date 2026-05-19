interface SvgIconProps {
  className?: string;
  height?: number | string;
  width?: number | string;
}

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

function appendPath(svg: SVGSVGElement, d: string) {
  const path = document.createElementNS(SVG_NAMESPACE, "path");
  path.setAttribute("d", d);
  svg.appendChild(path);
}
function createSvgIconElement(
  props?: SvgIconProps,
  children?: (svg: SVGSVGElement) => void,
) {
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");

  svg.setAttribute("xmlns", SVG_NAMESPACE);
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("stroke-width", "2");
  children?.(svg);

  if (props?.className !== undefined) {
    svg.setAttribute("class", props.className);
  }
  if (props?.width !== undefined) {
    svg.setAttribute("width", String(props.width));
  }
  if (props?.height !== undefined) {
    svg.setAttribute("height", String(props.height));
  }

  return svg;
}

export { appendPath, createSvgIconElement };
