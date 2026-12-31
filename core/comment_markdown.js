// The textarea remains the source for editing, undo, and serialization.
function inline(parent, text) {
  const stack = [];
  let node = parent;
  let pos = 0;
  for (const match of text.matchAll(/\\[\\*_+~#]|\*+|_+|~{2,}/g)) {
    const token = match[0];
    node.append(text.slice(pos, match.index));
    pos = match.index + token.length;
    if (token[0] === '\\') {
      node.append(token[1]);
      continue;
    }
    const before = text[match.index - 1] || ' ';
    const after = text[pos] || ' ';
    let n = token.length;
    if ((token[0] === '~' ? n === 2 : n <= 3) && !(token[0] === '_' && /\w/.test(before) && /\w/.test(after))) {
      while (n && !/\s/.test(before) && stack.length) {
        const open = stack[stack.length - 1];
        if (open[0] !== token[0] || open.length > n) break;
        stack.pop();
        n -= open.length;
        node = node.parentNode;
      }
      while (n && !/\s/.test(after) && stack.length < 3) {
        const length = Math.min(2, n);
        const span = document.createElement(length === 1 ? 'em' :
            token[0] === '_' ? 'u' : token[0] === '~' ? 'del' : 'strong');
        node.append(span);
        node = span;
        stack.push(token[0].repeat(length));
        n -= length;
      }
    }
    if (n) node.append(token[0].repeat(n));
  }
  node.append(text.slice(pos));
  while (stack.length) {
    const unmatched = node;
    node = node.parentNode;
    unmatched.before(stack.pop());
    while (unmatched.firstChild) node.insertBefore(unmatched.firstChild, unmatched);
    unmatched.remove();
  }
}

export function renderCommentPreview(textarea) {
  const preview = textarea.nextElementSibling;
  const text = textarea.value;
  const fragment = document.createDocumentFragment();
  if (/[*_#+~\\]|^[ \t]*- /m.test(text)) {
    let list;
    for (const line of text.split('\n')) {
      const bullet = /^[ \t]*[-*+] +/.exec(line);
      if (bullet && !list) {
        list = document.createElement('ul');
        fragment.append(list);
      }
      if (!bullet) list = null;
      const heading = /^#{1,6}[ \t]+/.exec(line);
      const row = document.createElement(heading ? 'h3' : bullet ? 'li' : 'div');
      inline(row, line.slice((heading || bullet)?.[0].length || 0));
      if (!row.textContent) row.append(document.createElement('br'));
      (list || fragment).append(row);
    }
  }
  const formatted = !!fragment.querySelector('strong, em, u, del, ul, h3') ||
      (fragment.childNodes.length && /\\[\\*_+~#]/.test(text));
  preview.replaceChildren();
  if (formatted) preview.append(fragment);
  preview.hidden = !formatted;
  textarea.classList.toggle('scratchCommentFormatted', !!formatted);
}

export function addCommentPreview(textarea) {
  const preview = document.createElement('div');
  preview.className = 'scratchCommentPreview scratchCommentText';
  preview.dir = textarea.dir;
  preview.style.inset = textarea.style.margin;
  preview.hidden = true;
  preview.setAttribute('aria-hidden', 'true');
  textarea.after(preview);
  preview.addEventListener('mousedown', e => e.stopPropagation());
  preview.addEventListener('touchstart', e => e.stopPropagation());
  preview.addEventListener('click', () => textarea.focus());
  preview.addEventListener('wheel', e => {
    if (!e.ctrlKey && preview.scrollHeight > preview.clientHeight) e.stopPropagation();
  });
  textarea.addEventListener('blur', () => renderCommentPreview(textarea));
}
