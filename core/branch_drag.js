import Blockly from './blockly_namespace.js';

// Only the renderer sees these links. The VM and connection database continue
// to see the original stack until the pointer is released.
const previewLinks = new WeakMap();
export const cornerTarget = connection => connection && (previewLinks.has(connection) ?
  previewLinks.get(connection) : connection.targetConnection);

const fits = (a, b) => !b || (a && a.canConnectWithReason_(b) === Blockly.Connection.CAN_CONNECT);

export const unwrapForDrag = block => {
  if (!block.renderStatementPreview || !block.isMovable() || !block.isEditable() ||
      block.isCollapsed() || block.isInsertionMarker() || !block.previousConnection) return;
  const branches = block.inputList.filter(input => input.type === Blockly.NEXT_STATEMENT);
  if (branches.length !== 1 || branches[0].name !== 'SUBSTACK') return;
  const mouth = branches[0].connection;
  const above = block.previousConnection.targetConnection;
  const below = block.nextConnection?.targetConnection;
  const first = mouth.targetConnection;
  const head = mouth.targetBlock();
  const tail = head && head.lastConnectionInStack();
  if ((!first && !below) || mouth.getShadowDom() || above?.getShadowDom() ||
      block.nextConnection?.getShadowDom() || (head && !head.isMovable()) ||
      (above && !fits(above, first || below)) || (first && !fits(tail, below))) return;

  const origin = block.getRelativeToSurfaceXY();
  // startBlockDrag reuses this undo group and closes it on drop.
  if (!Blockly.Events.getGroup()) Blockly.Events.setGroup(true);
  if (above) block.previousConnection.disconnect();
  if (below) block.nextConnection.disconnect();
  if (first) mouth.disconnect();
  if (head && below) tail.connect(below);
  if (above) {
    above.connect(first || below);
  } else {
    const replacement = head || below.getSourceBlock();
    const xy = replacement.getRelativeToSurfaceXY();
    replacement.moveBy(origin.x - xy.x, origin.y - xy.y);
  }
};

// Move a contiguous segment from one statement chain into the other. Never
// disconnect during preview: a cancelled gesture must not reach the VM or undo.
const planMove = (host, mouth, distance) => {
  const grow = distance > 0;
  const inside = [];
  for (let b = mouth.targetBlock(); b; b = b.getNextBlock()) inside.push(b);
  let block = grow ? host.getNextBlock() : inside.pop();
  let offset = 0;
  let plan = null;
  const destination = grow && inside.length ? inside[inside.length - 1].nextConnection :
    grow ? mouth : host.nextConnection;
  if (!destination || destination.getShadowDom()) return null;
  const displaced = destination.targetConnection;
  const outsideHead = host.getNextBlock();
  const innerTail = block;
  while (block && block.isMovable() && !block.isInsertionMarker()) {
    const height = block.height - (block.nextConnection ? Blockly.BlockSvg.NOTCH_HEIGHT : 0);
    if (Math.abs(distance) < offset + height / 2) break;
    offset += height;
    const first = grow ? outsideHead : block;
    const last = grow ? block : innerTail;
    const source = first.previousConnection.targetConnection;
    const tail = last.nextConnection;
    const remainder = tail && tail.targetConnection;
    if (source && !source.getShadowDom() && !(tail && tail.getShadowDom()) &&
        fits(destination, first.previousConnection) && fits(source, remainder) && fits(tail, displaced)) {
      plan = {source, first: first.previousConnection, tail, remainder, destination, displaced,
        offset: grow ? offset : -offset};
    }
    block = grow ? block.getNextBlock() : inside.pop();
  }
  return plan;
};

const applyMove = ({source, first, tail, remainder, destination, displaced}) => {
  const group = Blockly.Events.getGroup();
  if (!group) Blockly.Events.setGroup(true);
  try {
    source.disconnect();
    if (remainder) tail.disconnect();
    if (displaced) destination.disconnect();
    if (remainder) source.connect(remainder);
    destination.connect(first);
    if (displaced) tail.connect(displaced);
  } finally {
    Blockly.Events.setGroup(group);
  }
};

const enclosingMouths = host => {
  const enclosing = [];
  for (let child = host, parent; (parent = child.getParent()); child = parent) {
    const slot = parent.getInputWithBlock(child);
    if (!slot) continue; // Previous blocks in the same stack have no mouth to resize.
    if (slot.type !== Blockly.NEXT_STATEMENT) break;
    const notch = !!child.lastConnectionInStack();
    enclosing.push({parent, slot, notch, rest: slot.renderHeight, blockHeight: parent.height,
      stackHeight: child.getHeightWidth().height - (notch ? Blockly.BlockSvg.NOTCH_HEIGHT : 0)});
  }
  return enclosing;
};

const cornerPreview = host => {
  let cornerLinks = new Map();
  return nextPlan => {
    const next = new Map();
    const pair = (a, b) => {
      if (a) next.set(a, b);
      if (b) next.set(b, a);
    };
    if (nextPlan && Blockly.FeatureFlags.enableJoinedStackCorners) {
      pair(nextPlan.source, nextPlan.remainder);
      pair(nextPlan.destination, nextPlan.first);
      pair(nextPlan.tail, nextPlan.displaced);
    }
    const changed = new Set();
    for (const conn of cornerLinks.keys()) {
      if (!next.has(conn)) {
        previewLinks.delete(conn);
        changed.add(conn.getSourceBlock());
      }
    }
    for (const [conn, target] of next) {
      if (!cornerLinks.has(conn) || cornerLinks.get(conn) !== target) {
        previewLinks.set(conn, target);
        changed.add(conn.getSourceBlock());
      }
    }
    cornerLinks = next;
    for (const block of changed) {
      // The host is already redrawn with its animated mouth height.
      if (block !== host && block.rendered) block.render(false, {dragged: true});
    }
  };
};

const fitEnclosing = (enclosing, delta) => {
  for (const {parent, slot, notch, rest, blockHeight, stackHeight} of enclosing) {
    if (!parent.rendered) break;
    const height = delta ? Math.max(Blockly.BlockSvg.MIN_STATEMENT_INPUT_HEIGHT, stackHeight + delta) : rest;
    if (slot.renderHeight !== height) {
      parent.renderStatementPreview({input: slot, height, notch, dragged: true});
    }
    delta = parent.height - blockHeight;
  }
};

const stackOffsets = () => {
  const shifted = new Map();
  const target = (connection, x, y) => {
    if (!connection) return;
    const root = connection.getSourceBlock().getSvgRoot();
    if (!shifted.has(root)) shifted.set(root, {previous: root.style.translate, x: 0, y: 0});
    Object.assign(shifted.get(root), {toX: x, toY: y});
  };
  const move = (plan, lipTravel) => {
    shifted.forEach(state => { state.toX = state.toY = 0; });
    if (!plan) return;
    const grow = plan.offset > 0;
    const x = plan.destination.x_ - plan.source.x_;
    const y = plan.destination.y_ - plan.source.y_ + (grow ? -lipTravel : lipTravel);
    target(plan.first, x, y);
    // The following stack inherits the SVG transform of the stack above it.
    if (grow) target(plan.remainder, -x, -plan.offset - y);
    else target(plan.displaced, 0, -plan.offset);
  };
  const draw = step => {
    let moving = false;
    shifted.forEach((state, root) => {
      state.x = step(state.x, state.toX);
      state.y = step(state.y, state.toY);
      if (!state.x && !state.y && !state.toX && !state.toY) {
        root.style.translate = state.previous;
        shifted.delete(root);
      } else {
        root.style.translate = `${state.x}px ${state.y}px`;
        moving ||= state.x !== state.toX || state.y !== state.toY;
      }
    });
    return moving;
  };
  const clear = () => {
    shifted.forEach(({previous}, root) => { root.style.translate = previous; });
    shifted.clear();
  };
  return {move, draw, clear};
};

const branchPreview = (host, input) => {
  const rest = input.renderHeight;
  const contents = input.connection.targetBlock();
  const restNotch = !contents || !!contents.lastConnectionInStack();
  const contentHeight = contents ? contents.getHeightWidth().height -
    (restNotch ? Blockly.BlockSvg.NOTCH_HEIGHT : 0) : 0;
  const hostHeight = host.height;
  const enclosing = enclosingMouths(host);
  const offsets = stackOffsets();
  const updateCorners = cornerPreview(host);
  let height = rest;
  let goal = rest;
  let notch = restNotch;
  let targetDelta = 0;
  let stackDelta = 0;
  let frame;
  const draw = () => {
    frame = 0;
    const instant = document.documentElement.hasAttribute('data-tw-no-wrap');
    const step = (v, end) => instant || Math.abs(end - v) < 0.5 ? end : (v + end) / 2;
    height = step(height, goal);
    host.renderStatementPreview({input, height, notch, dragged: true});
    const moving = offsets.draw(step);
    stackDelta = step(stackDelta, targetDelta);
    fitEnclosing(enclosing, stackDelta + host.height - hostHeight - (height - rest));
    if (moving || height !== goal || stackDelta !== targetDelta) frame = requestAnimationFrame(draw);
  };
  return {
    move(plan, distance) {
      updateCorners(plan);
      const offset = plan ? plan.offset : 0;
      const newHeight = Math.max(Blockly.BlockSvg.MIN_STATEMENT_INPUT_HEIGHT, contentHeight + offset);
      const empty = plan ? plan.source === input.connection : !contents;
      // Only an empty mouth can flex without separating two matching notches.
      const give = empty ? Math.max(-4, Math.min(4, (distance - offset) * 0.22)) : 0;
      goal = (plan ? newHeight : rest) + give;
      notch = !plan ? restNotch : plan.offset < 0 || !!plan.tail;
      offsets.move(plan, goal - rest);
      // Moving blocks across the lip doesn't add their height to the enclosing stack.
      targetDelta = goal - rest - offset;
      if (!frame) draw();
    },
    stop(restore) {
      cancelAnimationFrame(frame);
      offsets.clear();
      updateCorners(null);
      if (restore && host.rendered && host.getInput('SUBSTACK') === input) {
        host.renderStatementPreview({input, height: rest, notch: restNotch, dragged: true});
      }
      fitEnclosing(enclosing, 0);
    }
  };
};

const start = (host, event) => {
  if (event.button !== 0 || event.pointerType === 'touch' || !host.isMovable() ||
      !host.isEditable() || host.workspace.currentGesture_ || host.cancelBranchDrag_) return;
  event.preventDefault();
  event.stopPropagation();
  const element = host.branchLip_;
  const input = host.getInput('SUBSTACK');
  const mouth = input.connection;
  const preview = branchPreview(host, input);
  element.classList.add('blocklyBranchHeld');
  const listeners = new AbortController();
  const options = {capture: true, signal: listeners.signal};
  const finish = (restore = true) => {
    listeners.abort();
    host.cancelBranchDrag_ = null;
    element.classList.remove('blocklyBranchHeld');
    preview.stop(restore);
  };
  host.cancelBranchDrag_ = finish;
  const getPlan = e => host.isMovable() && host.isEditable() && host.branchLip_ === element &&
    host.getInput('SUBSTACK')?.connection === mouth &&
    planMove(host, mouth, (e.clientY - event.clientY) / host.workspace.scale);
  document.addEventListener('pointermove', e => {
    if (e.pointerId !== event.pointerId) return;
    const plan = getPlan(e);
    preview.move(plan, (e.clientY - event.clientY) / host.workspace.scale);
  }, options);
  document.addEventListener('pointerup', e => {
    if (e.pointerId !== event.pointerId) return;
    const plan = getPlan(e);
    finish();
    if (plan) applyMove(plan);
  }, options);
  document.addEventListener('pointercancel', e => {
    if (e.pointerId === event.pointerId) finish();
  }, options);
  window.addEventListener('blur', () => finish(), options);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      finish();
    }
  }, options);
};

export const renderBranchLip = (block, bottom) => {
  const eligible = block.hasStatementInput && block.nextConnection && !block.isInFlyout &&
    !block.isInsertionMarker() && !block.isCollapsed() && !block.workspace.options.readOnly &&
    block.getInput('SUBSTACK') && block.inputList.filter(i => i.type === Blockly.NEXT_STATEMENT).length === 1;
  if (!eligible) {
    if (block.branchLip_) {
      if (block.cancelBranchDrag_) block.cancelBranchDrag_(false);
      block.branchLip_.remove();
      block.branchGrip_.remove();
      block.branchLip_ = null;
    }
    return;
  }
  if (!block.branchLip_) {
    block.branchLip_ = Blockly.utils.createSvgElement('rect', {
      'class': 'blocklyBranchLip', height: 12, rx: 5
    }, block.getSvgRoot());
    block.branchLip_.addEventListener('pointerdown', e => start(block, e));
    block.branchGrip_ = Blockly.utils.createSvgElement('path', {
      'class': 'blocklyBranchGrip', 'pointer-events': 'none'
    }, block.getSvgRoot());
  }
  const inset = Blockly.BlockSvg.STATEMENT_INPUT_EDGE_WIDTH;
  const width = Math.max(0, block.stackBottomEdge_ - inset - 8);
  block.branchLip_.setAttribute('x', block.RTL ? -inset - width : inset);
  block.branchLip_.setAttribute('width', width);
  block.branchLip_.setAttribute('y', bottom - 14);
  const center = (block.RTL ? -1 : 1) * (inset + width / 2);
  block.branchGrip_.setAttribute('d', `M ${center - 5},${bottom - 8} h 10`);
};
