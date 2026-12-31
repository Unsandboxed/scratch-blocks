import Blockly from './blockly_namespace.js';
import './colours.js';

export function applyAnnotationColour(owner, root) {
  const color = owner.customColor;
  root.classList.toggle('blocklyCustomColour', !!color);
  root.style.setProperty('--annotation-fill', color || '');
  const background = color || (owner.isFrame && owner.color);
  let ink = '';
  if (background) {
    const linear = offset => {
      const value = parseInt(background.slice(offset, offset + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    };
    // Pick the higher WCAG contrast ratio against the annotation fill.
    ink = 0.2126 * linear(1) + 0.7152 * linear(3) + 0.0722 * linear(5) > 0.179 ? '#000000' : '#ffffff';
  }
  root.style.setProperty('--annotation-ink', ink);
  root.style.setProperty('--annotation-icons', ink &&
      (ink === '#ffffff' ? 'brightness(0) invert(1)' : 'brightness(0)'));
}

export function setAnnotationColour(owner, color, group) {
  if (color !== null && !/^#[\da-f]{6}$/i.test(color)) return;
  const old = owner.customColor || null;
  if (old === color) return;
  owner.customColor = color;
  const root = owner.svgGroup_ || owner.bubble_?.getSvgRoot();
  if (root) applyAnnotationColour(owner, root);
  const event = owner.isFrame ? new Blockly.Events.FrameChange(owner, 'customColor', old, color) :
      new Blockly.Events.CommentChange(owner, {customColor: old}, {customColor: color});
  if (group) event.group = group;
  Blockly.Events.fire(event);
}

export function colourButton(owner, root) {
  const workspace = owner.workspace || owner.workspace_;
  if (workspace.options.readOnly) return null;
  const label = Blockly.Msg.COLOUR_HUE_LABEL;
  const button = Blockly.utils.createSvgElement('image', {
    width: 16, height: 16, y: owner.isFrame ? 8 : 9,
    role: 'button', tabindex: 0, 'aria-label': label
  }, root);
  if (owner.isFrame) button.style.cursor = 'pointer';
  button.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', workspace.options.pathToMedia + 'palette.svg');
  Blockly.utils.createSvgElement('title', {}, button).textContent = label;
  const open = () => {
    if (owner.isLocked_ || owner.block_?.isInFlyout) return;
    const fallback = owner.isFrame ? owner.color : Blockly.Colours.commentFill;
    const picker = new Blockly.FieldColourSlider(owner.customColor || fallback);
    const group = Blockly.utils.genUid();
    const change = colour => {
      if (button.isConnected && !owner.isLocked_) setAnnotationColour(owner, colour, group);
    };
    picker.openPicker_(button, workspace, change);
  };
  button.addEventListener('pointerdown', e => {
    e.stopPropagation();
    e.preventDefault();
  });
  button.addEventListener('touchstart', e => e.stopPropagation());
  button.addEventListener('click', e => { e.stopPropagation(); open(); });
  button.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      open();
    }
  });
  return button;
}

export function positionColourButton(button, x, visible) {
  if (!button) return;
  button.setAttribute('x', x);
  button.style.display = visible ? '' : 'none';
}
