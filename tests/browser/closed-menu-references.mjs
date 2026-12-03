// axe cannot resolve aria-controls on a menu trigger while its menu is closed, because the menu is hidden. The
// reference is still correct when the element exists in the document. Accept only that case, and only when the id
// named in aria-controls is present, so a broken reference still fails.
export async function reviewClosedMenuReferences(page, incomplete) {
  return page.evaluate(incomplete => incomplete
    .map(rule => ({
      ...rule,
      nodes: rule.nodes.filter(node => {
        if (rule.id !== 'aria-valid-attr-value') return true;
        const summary = node.summary ?? '';
        const match = summary.match(/aria-controls="([^"]+)"/);
        if (!match || !summary.includes('Unable to determine if aria-controls')) return true;
        const selector = node.target?.length === 1 ? node.target[0] : null;
        const trigger = selector ? document.querySelector(selector) : null;
        return !(trigger && document.getElementById(match[1]));
      }),
    }))
    .filter(rule => rule.nodes.length > 0), incomplete);
}
