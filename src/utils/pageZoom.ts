/**
 * The dashboards are drawn smaller on computers (styles/scale.css). The browser reports positions
 * in screen pixels, but `top`, `left` and `width` inside the page are made smaller again. These
 * helpers give both in the page's own pixels.
 *
 * Older browsers without `currentCSSZoom` already report positions that way.
 */
export function pageZoom(): number {
  return (document.body as { currentCSSZoom?: number }).currentCSSZoom || 1;
}

export function pageRect(element: Element) {
  const zoom = pageZoom();
  const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
  return {
    left: left / zoom,
    top: top / zoom,
    right: right / zoom,
    bottom: bottom / zoom,
    width: width / zoom,
    height: height / zoom,
  };
}
