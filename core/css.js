/**
 * @license
 * Visual Blocks Editor
 *
 * Copyright 2013 Google Inc.
 * https://developers.google.com/blockly/
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/**
 * @fileoverview Inject Blockly's CSS synchronously.
 * @author fraser@google.com (Neil Fraser)
 */

/**
 * @name Blockly.Css
 * @namespace
 */

import Blockly from './blockly_namespace.js';
import './colours.js';
import '../closure-library/closure/goog/useragent/useragent.js';

Blockly.Css = Blockly.Css || {};

/**
 * List of cursors.
 * @enum {string}
 */
Blockly.Css.Cursor = {
  OPEN: 'handopen',
  CLOSED: 'handclosed',
  DELETE: 'handdelete'
};

/**
 * Current cursor (cached value).
 * @type {string}
 * @private
 */
Blockly.Css.currentCursor_ = '';

/**
 * Large stylesheet added by Blockly.Css.inject.
 * @type {Element}
 * @private
 */
Blockly.Css.styleSheet_ = null;

/**
 * Path to media directory, with any trailing slash removed.
 * @type {string}
 * @private
 */
Blockly.Css.mediaPath_ = '';

/**
 * Inject the CSS into the DOM.  This is preferable over using a regular CSS
 * file since:
 * a) It loads synchronously and doesn't force a redraw later.
 * b) It speeds up loading by not blocking on a separate HTTP transfer.
 * c) The CSS content may be made dynamic depending on init options.
 * @param {boolean} hasCss If false, don't inject CSS
 *     (providing CSS becomes the document's responsibility).
 * @param {string} pathToMedia Path from page to the Blockly media directory.
 */
Blockly.Css.inject = function(hasCss, pathToMedia) {
  // Clear the CSS if it has already been injected.
  if (Blockly.Css.styleSheet_) {
    document.head.removeChild(Blockly.Css.styleSheet_.ownerNode);
  }
  // Placeholder for cursor rule.  Must be first rule (index 0).
  var text = '.blocklyDraggable {}\n';
  if (hasCss) {
    text += Blockly.Css.CONTENT.join('\n');
    if (Blockly.FieldDate) {
      text += Blockly.FieldDate.CSS.join('\n');
    }
  }
  // Strip off any trailing slash (either Unix or Windows).
  Blockly.Css.mediaPath_ = pathToMedia.replace(/[\\/]$/, '');
  text = text.replace(/<<<PATH>>>/g, Blockly.Css.mediaPath_);
  // Dynamically replace colours in the CSS text, in case they have
  // been set at run-time injection.
  // Process longer colour properties first to handle common prefixes.
  var compareByLength = function(a, b) { return b.length - a.length; };
  var colourProperties = Object.keys(Blockly.Colours).sort(compareByLength);
  for (var i = 0, colourProperty; colourProperty = colourProperties[i]; i++) {
    // Replace all
    text = text.replace(
      new RegExp('\\$colour\\_' + colourProperty, 'g'),
      Blockly.Colours[colourProperty]
    );
  }

  // Inject CSS tag at start of head.
  var cssNode = document.createElement('style');
  document.head.insertBefore(cssNode, document.head.firstChild);

  var cssTextNode = document.createTextNode(text);
  cssNode.appendChild(cssTextNode);
  Blockly.Css.styleSheet_ = cssNode.sheet;
};

/**
 * Set the cursor to be displayed when over something draggable.
 * See See https://github.com/google/blockly/issues/981 for context.
 * @param {Blockly.Css.Cursor} cursor Enum.
 * @deprecated April 2017.
 */
Blockly.Css.setCursor = function(cursor) {
  console.warn('Deprecated call to Blockly.Css.setCursor.' +
    'See https://github.com/google/blockly/issues/981 for context');
};

/**
 * Array making up the CSS content for Blockly.
 */
Blockly.Css.CONTENT = [
  '.blocklySvg {',
    'background-color: $colour_workspace;',
    'outline: none;',
    'overflow: hidden;',  /* IE overflows by default. */
    'position: absolute;',
    'display: block;',
  '}',

  /* Necessary to position the drag surface */
  '.blocklyRelativeWrapper {',
    'position: relative;',
    'width: 100%;',
    'height: 100%;',
  '}',

  '.blocklyWidgetDiv {',
    'display: none;',
    'position: absolute;',
    'z-index: 99999;', /* big value for bootstrap3 compatibility */
  '}',

  '.injectionDiv {',
    'height: 100%;',
    'position: relative;',
    'overflow: hidden;', /* So blocks in drag surface disappear at edges */
    'touch-action: none',
  '}',

  '.blocklyNonSelectable {',
    'user-select: none;',
    '-moz-user-select: none;',
    '-webkit-user-select: none;',
    '-ms-user-select: none;',
  '}',

  '.blocklyWidgetDiv.fieldTextInput {',
    'overflow: hidden;',
    'border: 1px solid;',
    'box-sizing: border-box;',
    'transform-origin: 0 0;',
    '-ms-transform-origin: 0 0;',
    '-moz-transform-origin: 0 0;',
    '-webkit-transform-origin: 0 0;',
  '}',

  '.blocklyWidgetDiv.fieldTextInput.removableTextInput {',
    'overflow: visible;',
  '}',

  '.blocklyTextDropDownArrow {',
    'position: absolute;',
  '}',

  '.blocklyTextRemoveIcon {',
    'position: absolute;',
    'width: 24px;',
    'height: 24px;',
    'top: -40px;',
    'left: 50%;',
    'margin-left: -12px;',
    'cursor: pointer;',
  '}',

  '.blocklyNonSelectable {',
    'user-select: none;',
    '-moz-user-select: none;',
    '-webkit-user-select: none;',
    '-ms-user-select: none;',
  '}',

  '.blocklyWsDragSurface {',
    'display: none;',
    'position: absolute;',
    'top: 0;',
    'left: 0;',
  '}',
  /* Added as a separate rule with multiple classes to make it more specific
     than a bootstrap rule that selects svg:root. See issue #1275 for context.
  */
  '.blocklyWsDragSurface.blocklyOverflowVisible {',
    'overflow: visible;',
  '}',

  '.blocklyBlockDragSurface {',
    'display: none;',
    'position: absolute;',
    'top: 0;',
    'left: 0;',
    'right: 0;',
    'bottom: 0;',
    'overflow: visible !important;',
    'z-index: 50;', /* Display above the toolbox */
  '}',

  '.blocklyTooltipDiv {',
    'background-color: #ffffc7;',
    'border: 1px solid #ddc;',
    'box-shadow: 4px 4px 20px 1px rgba(0,0,0,.15);',
    'color: #000;',
    'display: none;',
    'font-family: "Helvetica Neue", Helvetica, sans-serif;',
    'font-size: 9pt;',
    'opacity: 0.9;',
    'padding: 2px;',
    'position: absolute;',
    'z-index: 100000;', /* big value for bootstrap3 compatibility */
  '}',

  '.blocklyDropDownDiv {',
    'position: fixed;',
    'left: 0;',
    'top: 0;',
    'z-index: 1000;',
    'display: none;',
    'border: 1px solid;',
    'border-radius: 4px;',
    'box-shadow: 0px 0px 8px 1px ' + Blockly.Colours.dropDownShadow + ';',
    'padding: 4px;',
    '-webkit-user-select: none;',
    'min-height: 15px',
  '}',

  '.blocklyDropDownContent {',
    'max-height: 300px;', // @todo: spec for maximum height.
    'overflow: auto;',
  '}',

  '.blocklyDropDownArrow {',
    'position: absolute;',
    'left: 0;',
    'top: 0;',
    'width: 16px;',
    'height: 16px;',
    'z-index: -1;',
    'background-color: inherit;',
    'border-color: inherit;',
  '}',

  '.blocklyDropDownButton {',
    'display: inline-block;',
    'float: left;',
    'padding: 0;',
    'margin: 4px;',
    'border-radius: 4px;',
    'outline: none;',
    'border: 1px solid;',
    'transition: box-shadow .1s;',
    'cursor: pointer;',
  '}',

  '.blocklyDropDownButtonHover {',
    'box-shadow: 0px 0px 0px 4px ' + Blockly.Colours.fieldShadow + ';',
  '}',

  '.blocklyDropDownButton:active {',
    'box-shadow: 0px 0px 0px 6px ' + Blockly.Colours.fieldShadow + ';',
  '}',

  '.blocklyDropDownButton > img {',
    'width: 80%;',
    'height: 80%;',
    'margin-top: 5%',
  '}',

  '.blocklyDropDownPlaceholder {',
    'display: inline-block;',
    'float: left;',
    'padding: 0;',
    'margin: 4px;',
  '}',

  '.blocklyNumPadButton {',
    'display: inline-block;',
    'float: left;',
    'padding: 0;',
    'width: 48px;',
    'height: 48px;',
    'margin: 4px;',
    'border-radius: 4px;',
    'background: $colour_numPadBackground;',
    'color: $colour_numPadText;',
    'outline: none;',
    'border: 1px solid $colour_numPadBorder;',
    'cursor: pointer;',
    'font-weight: 600;',
    'font-family: "Helvetica Neue", Helvetica, sans-serif;',
    'font-size: 12pt;',
    '-webkit-tap-highlight-color: rgba(0,0,0,0);',
  '}',

  '.blocklyNumPadButton > img {',
    'margin-top: 10%;',
    'width: 80%;',
    'height: 80%;',
  '}',

  '.blocklyNumPadButton:active {',
    'background: $colour_numPadActiveBackground;',
    '-webkit-tap-highlight-color: rgba(0,0,0,0);',
  '}',

  '.arrowTop {',
    'border-top: 1px solid;',
    'border-left: 1px solid;',
    'border-top-left-radius: 4px;',
    'border-color: inherit;',
  '}',

  '.arrowBottom {',
    'border-bottom: 1px solid;',
    'border-right: 1px solid;',
    'border-bottom-right-radius: 4px;',
    'border-color: inherit;',
  '}',

  '.valueReportBox {',
    'color: $colour_valueReportForeground;',
    'min-width: 50px;',
    'max-width: 300px;',
    'max-height: 200px;',
    'overflow: auto;',
    'word-wrap: break-word;',
    'white-space: pre-wrap;',
    'user-select: text;',
    '-moz-user-select: text;',
    '-webkit-user-select: text;',
    '-ms-user-select: text;',
    'text-align: center;',
    'font-family: "Helvetica Neue", Helvetica, sans-serif;',
    'font-size: .8em;',
  '}',

  '.blocklyResizeSE {',
    'cursor: se-resize;',
    'fill: #aaa;',
  '}',

  '.blocklyResizeSW {',
    'cursor: sw-resize;',
    'fill: #aaa;',
  '}',

  '.blocklyResizeLine {',
    'stroke: #888;',
    'stroke-width: 1;',
  '}',

  '.blocklyHighlightedConnectionPath {',
    'fill: none;',
    'stroke: #fc3;',
    'stroke-width: 4px;',
  '}',

  '.blocklyPath {',
    'stroke-width: 1px;',
  '}',

  '.blocklySelected>.blocklyPath {',
    // 'stroke: #fc3;',
    // 'stroke-width: 3px;',
  '}',

  '.blocklySelected>.blocklyPathLight {',
    'display: none;',
  '}',

  '.blocklyGroupCandidate {',
    'filter: drop-shadow(0 0 1px white) drop-shadow(0 0 3px #4c97ff);',
  '}',

  '.blocklyBranchLip {',
    'fill: transparent;',
    'cursor: ns-resize;',
  '}',
  '.blocklyBranchGrip {',
    'opacity: 0;',
    'stroke: rgba(0,0,0,.32);',
    'stroke-width: 2.5;',
    'stroke-linecap: round;',
    'stroke-dasharray: .1 4.8;',
  '}',
  '.blocklyBranchLip:hover + .blocklyBranchGrip, .blocklyBranchHeld + .blocklyBranchGrip {',
    'opacity: 1;',
  '}',
  '.blocklySvg:has(.blocklyBranchHeld), .blocklySvg:has(.blocklyBranchHeld) * {',
    'cursor: ns-resize !important;',
  '}',

  '.blocklyDraggable {',
    /* backup for browsers (e.g. IE11) that don't support grab */
    'cursor: url("<<<PATH>>>/handopen.cur"), auto;',
    'cursor: grab;',
    'cursor: -webkit-grab;',
    'cursor: -moz-grab;',
  '}',

   '.blocklyDragging {',
    /* backup for browsers (e.g. IE11) that don't support grabbing */
    'cursor: url("<<<PATH>>>/handclosed.cur"), auto;',
    'cursor: grabbing;',
    'cursor: -webkit-grabbing;',
    'cursor: -moz-grabbing;',
  '}',
  /* Changes cursor on mouse down. Not effective in Firefox because of
    https://bugzilla.mozilla.org/show_bug.cgi?id=771241 */
  '.blocklyDraggable:active {',
    /* backup for browsers (e.g. IE11) that don't support grabbing */
    'cursor: url("<<<PATH>>>/handclosed.cur"), auto;',
    'cursor: grabbing;',
    'cursor: -webkit-grabbing;',
    'cursor: -moz-grabbing;',
  '}',
  /* Change the cursor on the whole drag surface in case the mouse gets
     ahead of block during a drag. This way the cursor is still a closed hand.
   */
  '.blocklyBlockDragSurface .blocklyDraggable {',
    /* backup for browsers (e.g. IE11) that don't support grabbing */
    'cursor: url("<<<PATH>>>/handclosed.cur"), auto;',
    'cursor: grabbing;',
    'cursor: -webkit-grabbing;',
    'cursor: -moz-grabbing;',
  '}',

  '.blocklyDragging.blocklyDraggingDelete {',
    'cursor: url("<<<PATH>>>/handdelete.cur"), auto;',
  '}',

  '.blocklyDragging.blocklyDraggingMouseThrough {',
    'pointer-events: none;',
  '}',

  '.blocklyToolboxDelete {',
    'cursor: url("<<<PATH>>>/handdelete.cur"), auto;',
  '}',

  '.blocklyToolboxGrab {',
    'cursor: url("<<<PATH>>>/handclosed.cur"), auto;',
    'cursor: grabbing;',
    'cursor: -webkit-grabbing;',
  '}',

  '.blocklyToolboxDeleteMode .blocklyToolboxDeleteOverlay {',
    'opacity: 1;',
    'visibility: visible;',
    'transition-delay: 0s;',
  '}',

  '.blocklyToolboxDeleteOverlay {',
    'position: absolute;',
    'z-index: 45;',
    'display: flex;',
    'align-items: center;',
    'justify-content: center;',
    'opacity: 0;',
    'visibility: hidden;',
    'transition: opacity var(--blockly-modern-medium) var(--blockly-modern-ease), visibility 0s linear var(--blockly-modern-medium);',
    'will-change: opacity;',
    'pointer-events: none;',
    'background: rgba(30, 35, 46, 0.045);',
    '-webkit-backdrop-filter: blur(6px) saturate(0.9);',
    'backdrop-filter: blur(6px) saturate(0.9);',
  '}',

  '.blocklyToolboxDeleteOverlayIcon {',
    'width: 72px;',
    'height: 72px;',
    'opacity: 0.92;',
    'filter: drop-shadow(0 6px 16px rgba(0, 0, 0, 0.28));',
  '}',

  '.blocklyToolboxDeleteOverlayBody {',
    'fill: rgba(255, 255, 255, 0.82);',
  '}',

  '.blocklyToolboxDeleteOverlayLid,',
  '.blocklyToolboxDeleteOverlayHandle {',
    'fill: rgba(255, 255, 255, 0.96);',
  '}',

  '.blocklyDragging>.blocklyPath,',
  '.blocklyDragging>.blocklyPathLight {',
    'fill-opacity: 1.0;',
    'stroke-opacity: 1.0;',
  '}',

  '.blocklyDragging>.blocklyPath {',
  '}',

  '.blocklyDisabled>.blocklyPath {',
    'fill-opacity: .5;',
    'stroke-opacity: .5;',
  '}',

  '.blocklyInsertionMarker>.blocklyPath {',
    'stroke: none;',
  '}',

  '.blocklyText {',
    'fill: $colour_text;',
    'font-family: "Helvetica Neue", "Segoe UI", Helvetica, sans-serif;',
    'font-size: 12pt;',
    'font-weight: 500;',
  '}',

  '.blocklyTextField {',
    'fill: $colour_text;',
    'font-family: "Helvetica Neue", "Segoe UI", Helvetica, sans-serif;',
    'font-size: 12pt;',
    'font-weight: 500;',
  '}',

  '.blocklyTextTruncated {',
    'font-size: 11pt;',
  '}',

  '.blocklyCheckbox {',
    'fill: $colour_textFieldText;',
  '}',
  '.blocklyBooleanCheckbox {',
    'display: none;',
    'pointer-events: none;',
  '}',
  '.blocklyInputOutline:hover + .blocklyBooleanCheckbox {',
    'display: block;',
  '}',

  '.blocklyNonEditableText>text {',
    'pointer-events: none;',
  '}',
  '.blocklyNonEditableText>text,',
  '.blocklyEditableText>text {',
    'fill: $colour_textFieldText;',
  '}',

  '.blocklyEditableText>.blocklyEditableLabel {',
    'fill: #fff;',
  '}',

  '.blocklyDropdownText {',
    'fill: $colour_text !important;',
  '}',

  '.blocklyBubbleText {',
    'fill: $colour_textFieldText;',
  '}',
  '.blocklyFlyout {',
    'position: absolute;',
    'z-index: 20;',
  '}',
  '.blocklyFlyoutButton {',
    'fill: none;',
    'pointer-events: all;',
  '}',

  '.blocklyFlyoutButtonBackground {',
    'stroke: $colour_buttonBorder;',
  '}',

  '.blocklyFlyoutButton .blocklyText {',
    'fill: $colour_buttonForeground;',
  '}',

  '.blocklyFlyoutButtonShadow {',
    'fill: transparent;',
  '}',

  '.blocklyFlyoutButton:hover {',
    'fill: $colour_buttonActiveBackground;',
    'cursor: pointer;',
  '}',

  '.blocklyFlyoutLabel {',
    'cursor: default;',
  '}',

  '.blocklyFlyoutLabelBackground {',
    'opacity: 0;',
  '}',

  '.blocklyTouchTargetBackground {',
    'fill: transparent;',
    'cursor: pointer;',
  '}',

  '.blocklyFlyoutLabelText {',
    'font-family: "Helvetica Neue", Helvetica, sans-serif;',
    'font-size: 14pt;',
    'fill: $colour_flyoutLabelColor;',
    'font-weight: bold;',
  '}',

  '.blocklyFlyoutLabel.providedByLabel .blocklyFlyoutLabelBackground {',
    'opacity: 0;',
  '}',

  '.blocklyFlyoutLabel.providedByLabel .blocklyFlyoutLabelText {',
    'font-size: 12.5pt;',
    'font-weight: 600;',
    'fill: $colour_flyoutLabelColor;',
    'opacity: .55;',
  '}',

  '.blocklyFlyoutLabelIconPath {',
    'stroke: $colour_toolboxText;',
    'stroke-width: 1.6px;',
    'stroke-linecap: round;',
    'stroke-linejoin: round;',
    'fill: none;',
    'opacity: .62;',
    'pointer-events: none;',
  '}',

  '.blocklyFlyoutLabelIconText {',
    'font-family: "Helvetica Neue", Helvetica, sans-serif;',
    'font-size: 8pt;',
    'font-weight: 600;',
    'letter-spacing: 0;',
    'fill: $colour_toolboxText;',
    'opacity: .6;',
    'pointer-events: none;',
  '}',

  /*
    Don't allow users to select text.  It gets annoying when trying to
    drag a block and selected text moves instead.
  */
  '.blocklySvg text, .blocklyBlockDragSurface text, .blocklyFlyout text, .blocklyToolboxDiv text {',
    'user-select: none;',
    '-moz-user-select: none;',
    '-webkit-user-select: none;',
    'cursor: inherit;',
  '}',

  '.blocklyFrameHeader { cursor: grab; }',
  '.blocklyFrameDropTarget .blocklyFrameBody { stroke-dasharray: none; stroke-width: 2; }',
  '.blocklyFrameDropTarget .blocklyFrameHeader { fill-opacity: 1; }',
  '.blocklyFrameDragging .blocklyFrameHeader {',
    'cursor: grabbing;',
    'fill-opacity: 1;',
    'filter: drop-shadow(0 2px 2px rgba(0, 0, 0, .28));',
  '}',
  '.blocklyFrameDragging .blocklyFrameBody { fill-opacity: .12; stroke-width: 2; }',
  '@media (prefers-reduced-motion: no-preference) {',
    '.blocklyFrameHeader { transition: filter 120ms ease-out, fill-opacity 120ms ease-out; }',
    '.blocklyFrameBody { transition: stroke-width 120ms ease-out, fill-opacity 120ms ease-out; }',
  '}',

  '.blocklyFrameCommentHidden { display: none !important; }',
  '.blocklyHidden, .blocklyHidden[data-shapes] * {',
    'visibility: hidden !important;',
    'pointer-events: none !important;',
  '}',

  // Explicitly hiding the descendents too improves performance in Chrome.
  '.blocklyCulled, .blocklyCulled * {',
    'display: none !important;',
  '}',

  '.blocklyFieldDropdown:not(.blocklyHidden) {',
    'display: block;',
  '}',

  '.blocklyIconGroup {',
    'cursor: default;',
  '}',

  '.blocklyIconGroup:not(:hover),',
  '.blocklyIconGroupReadonly {',
    'opacity: .6;',
  '}',

  '.blocklyIconShape {',
    'fill: #00f;',
    'stroke: #fff;',
    'stroke-width: 1px;',
  '}',

  '.blocklyIconSymbol {',
    'fill: #fff;',
  '}',

  '.blocklyMinimalBody {',
    'margin: 0;',
    'padding: 0;',
  '}',

  '.blocklyCommentForeignObject {',
    'position: relative;',
    'z-index: 0;',
  '}',

  '.blocklyCommentRect {',
    'fill: #E7DE8E;',
    'stroke: #bcA903;',
    'stroke-width: 1px',
  '}',

  '.blocklyCommentTarget {',
    'fill: transparent;',
    'stroke: #bcA903;',
  '}',

  '.blocklyCommentTargetFocused {',
    'fill: none;',
  '}',

  '.blocklyCommentHandleTarget {',
    'fill: none;',
  '}',

  '.blocklyCommentHandleTargetFocused {',
    'fill: transparent;',
  '}',

  '.blocklyFocused>.blocklyCommentRect {',
    'fill: #B9B272;',
    'stroke: #B9B272;',
  '}',

  '.blocklySelected>.blocklyCommentTarget {',
    'stroke: #fc3;',
    'stroke-width: 3px;',
  '}',


  '.blocklyCommentTextarea {',
    'background-color: $colour_commentFill;',
    'border: 0;',
    'outline: 0;',
    'margin: 0;',
    'padding: 3px;',
    'resize: none;',
    'display: block;',
    'overflow: hidden;',
  '}',

  '.blocklyCommentDeleteIcon {',
    'cursor: pointer;',
    'fill: #000;',
    'display: none',
  '}',

  '.blocklySelected > .blocklyCommentDeleteIcon {',
    'display: block',
  '}',

  '.blocklyDeleteIconShape {',
    'fill: #000;',
    'stroke: #000;',
    'stroke-width: 1px;',
  '}',

  '.blocklyDeleteIconShape.blocklyDeleteIconHighlighted {',
    'stroke: #fc3;',
  '}',

  // Scratch Comments

  '.scratchCommentForeignObject {',
    'position: relative;',
  '}',

  '.scratchCommentBody {',
    'background-color: #fef49c;',
    'border-radius: 4px;',
  '}',

  '.scratchCommentRect {',
    'fill: $colour_commentFill;',
  '}',

  '.scratchWorkspaceCommentBorder {',
    'stroke: $colour_commentBorder;',
    'stroke-width: 1px;',
  '}',

  '.scratchCommentTopBar {',
    'fill: #000000;',
    'fill-opacity: 0.1',
  '}',

  '.blocklyCustomColour > .blocklyFrameBody { stroke: var(--annotation-fill); }',
  '.blocklyCustomColour > .scratchCommentRect, .blocklyCustomColour > .blocklyFrameBody,',
  '.blocklyCustomColour > .blocklyFrameHeader { fill: var(--annotation-fill) !important; }',
  '.blocklyCustomColour .scratchCommentBody { background: var(--annotation-fill) !important; }',
  '.blocklyCustomColour .scratchCommentTextarea { background: transparent !important; }',
  '.blocklyFrame > image, .scratchComment > image { filter: var(--annotation-icons, $colour_commentIconFilter); }',
  '.blocklyFrame > .blocklyFrameText { fill: var(--annotation-ink); }',
  '.blocklyFrame > .blocklyFrameHeader { fill-opacity: 1; }',
  '.blocklyCustomColour .scratchCommentText, .blocklyCustomColour > .blocklyFrameText {',
    'color: var(--annotation-ink) !important; fill: var(--annotation-ink) !important;',
  '}',
  '.blocklyCustomColour .scratchCommentTextarea::placeholder { color: var(--annotation-ink); opacity: .7; }',

  '.scratchCommentText {',
    'color: $colour_commentInk;',
    'fill: $colour_commentInk;',
    'font-family: "Helvetica Neue", Helvetica, sans-serif;',
    'font-size: 12pt;',
    'font-weight: 400;',
  '}',

  '.scratchCommentTextarea {',
    'background-color: transparent;',
    'border: 0;',
    'outline: 0;',
    'padding: 0;',
    'resize: none;',
  '}',

  '.scratchCommentTextarea::placeholder {',
    'color: $colour_commentInk;',
    'opacity: .7;',
    'font-style: italic;',
  '}',

  '.scratchCommentFormatted:not(:focus) { opacity: 0; }',
  '.scratchCommentTextarea:focus + .scratchCommentPreview { display: none; }',
  '.scratchCommentPreview {',
    'position: absolute; overflow: auto; white-space: pre-wrap;',
    'overflow-wrap: anywhere; cursor: text;',
  '}',
  '.scratchCommentPreview ul { margin: 0; padding-inline-start: 1.4em; list-style: disc; }',
  '.scratchCommentPreview h3 { margin: 0; line-height: 1.2; }',

  '.scratchCommentResizeSE {',
    'cursor: se-resize;',
    'fill: transparent;',
  '}',

  '.scratchCommentResizeSW {',
    'cursor: sw-resize;',
    'fill: transparent;',
  '}',

  '.blocklyHtmlInput {',
    'border: none;',
    'font-family: "Helvetica Neue", Helvetica, sans-serif;',
    'font-size: 12pt;',
    'height: 100%;',
    'margin: 0;',
    'outline: none;',
    'box-sizing: border-box;',
    'width: 100%;',
    'text-align: center;',
    'color: $colour_textFieldText;',
    'background-color: $colour_textField;',
    'font-weight: 500;',
    'color-scheme: light;',
  '}',

  '.blocklyMainBackground {',
    'stroke-width: 1;',
    'stroke: #c6c6c6;',  /* Equates to #ddd due to border being off-pixel. */
  '}',

  '.blocklyMutatorBackground {',
    'fill: #fff;',
    'stroke: #ddd;',
    'stroke-width: 1;',
  '}',

  '.blocklyFlyoutBackground {',
    'fill: $colour_flyout;',
    'fill-opacity: .8;',
  '}',

  '.blocklyFlyoutEdgeGradient stop {',
    'stop-color: $colour_flyout;',
  '}',

  '.blocklyMainWorkspaceScrollbar {',
    'z-index: 20;',
  '}',

  '.blocklyFlyoutScrollbar {',
    'z-index: 30;',
  '}',

  '.blocklyScrollbarHorizontal, .blocklyScrollbarVertical {',
    'position: absolute;',
    'outline: none;',
  '}',

  '.blocklyScrollbarBackground {',
    'opacity: 0;',
  '}',

  '.blocklyScrollbarHandle {',
    'fill: $colour_scrollbar;',
  '}',

  '.blocklyScrollbarBackground:hover+.blocklyScrollbarHandle,',
  '.blocklyScrollbarHandle:hover {',
    'fill: $colour_scrollbarHover;',
  '}',

  '.blocklyZoom>image {',
    'opacity: 1;',
    'filter: $colour_zoomIconFilter;',
  '}',

  /* Darken flyout scrollbars due to being on a grey background. */
  /* By contrast, workspace scrollbars are on a white background. */
  '.blocklyFlyout .blocklyScrollbarHandle {',
    'fill: #bbb;',
  '}',

  '.blocklyFlyout .blocklyScrollbarBackground:hover+.blocklyScrollbarHandle,',
  '.blocklyFlyout .blocklyScrollbarHandle:hover {',
    'fill: #aaa;',
  '}',

  '.blocklyFlyoutEdgeFade {',
    'pointer-events: none;',
    'opacity: 0;',
    'transition: opacity var(--blockly-modern-fast) var(--blockly-modern-ease);',
  '}',

  '.blocklyFlyout:not(.blocklyFlyoutVariant-modern-list) .blocklyFlyoutEdgeFade {',
    'display: none;',
  '}',

  '.blocklyInvalidInput {',
    'background: #faa;',
  '}',

  '.blocklyAngleCircle {',
    'stroke-width: 1;',
  '}',

  '.blocklyAngleCenterPoint {',
    'stroke: #fff;',
    'stroke-width: 1;',
    'fill: #fff;',
  '}',

  '.blocklyAngleDragHandle {',
    'stroke: #fff;',
    'stroke-width: 5;',
    'stroke-opacity: 0.25;',
    'fill: #fff;',
    'cursor: pointer;',
  '}',

  '.blocklyAngleDragArrow {',
    'pointer-events: none',
  '}',

  '.blocklyAngleMarks {',
    'stroke: #fff;',
    'stroke-width: 1;',
    'stroke-opacity: 0.5;',
  '}',

  '.blocklyAngleGauge {',
    'fill: #fff;',
    'fill-opacity: 0.20;',
  '}',

  '.blocklyAngleLine {',
    'stroke: #fff;',
    'stroke-width: 1;',
    'stroke-linecap: round;',
    'pointer-events: none;',
  '}',

  '.blocklyContextMenu {',
    'border-radius: 4px;',
    'max-height: 100%;',
  '}',

  '.blocklyDropdownMenu {',
    'padding: 0 !important;',
  '}',
  '.blocklyDropdownThumbnailRow {',
    'display: inline-flex;',
    'align-items: center;',
    'gap: 6px;',
    'vertical-align: middle;',
  '}',
  '.blocklyDropdownThumbnailRow img {',
    'object-fit: contain;',
  '}',
  '.goog-option-selected .goog-menuitem-content:has(> .blocklyDropdownThumbnailRow) {',
    'display: flex;',
    'align-items: center;',
    'column-gap: 8px;',
  '}',

  '.blocklyDropDownNumPad {',
    'background-color: $colour_numPadBackground;',
  '}',

  /* Override the default Closure URL. */
  '.blocklyWidgetDiv .goog-option-selected .goog-menuitem-checkbox,',
  '.blocklyWidgetDiv .goog-option-selected .goog-menuitem-icon {',
    'background: url(<<<PATH>>>/sprites.png) no-repeat -48px -16px !important;',
  '}',

  '.blocklyToolboxDeleteOverlay, .blocklyToolboxDiv {',
    '--blockly-modern-fast: 160ms;',
    '--blockly-modern-medium: 220ms;',
    '--blockly-modern-ease: cubic-bezier(0.2, 0, 0, 1);',
  '}',

  /* Category tree in Toolbox. */
  '.blocklyToolboxDiv {',
    'background-color: $colour_toolbox;',
    'color: $colour_toolboxText;',
    // Hide the scrollbar because we shall implement our own.
    'overflow: hidden;', // Everything else.
    '-ms-overflow-style: none;', // Edge and IE.
    'scrollbar-width: none;', // FireFox.
    // // end scrollbar hack
    'position: absolute;',
    'font-family: "Helvetica Neue", Helvetica, sans-serif;',
    'z-index: 40;', /* so blocks go over toolbox when dragging */
    '-webkit-tap-highlight-color: transparent;', /* issue #1345 */
  '}',

  '.blocklyTreeRoot {',
    'padding: 4px 0;',
  '}',

  '.blocklyTreeRoot:focus {',
    'outline: none;',
  '}',

  '.blocklyTreeRow {',
    'height: 22px;',
    'line-height: 22px;',
    'margin-bottom: 3px;',
    'padding-right: 8px;',
    'white-space: nowrap;',
  '}',

  '.blocklyHorizontalTree {',
    'float: left;',
    'margin: 1px 5px 8px 0;',
  '}',

  '.blocklyHorizontalTreeRtl {',
    'float: right;',
    'margin: 1px 0 8px 5px;',
  '}',

  '.blocklyToolboxDiv[dir="RTL"] .blocklyTreeRow {',
    'margin-left: 8px;',
  '}',

  '.blocklyTreeRow:not(.blocklyTreeSelected):hover {',
    'background-color: #e4e4e4;',
  '}',

  '.blocklyTreeSeparator {',
    'border-bottom: solid #e5e5e5 1px;',
    'height: 0;',
    'margin: 5px 0;',
  '}',

  '.blocklyTreeSeparatorHorizontal {',
    'border-right: solid #e5e5e5 1px;',
    'width: 0;',
    'padding: 5px 0;',
    'margin: 0 5px;',
  '}',

  '.blocklyTreeIcon {',
    'background-image: url(<<<PATH>>>/sprites.png);',
    'height: 16px;',
    'vertical-align: middle;',
    'width: 16px;',
  '}',

  '.blocklyTreeIconClosedLtr {',
    'background-position: -32px -1px;',
  '}',

  '.blocklyTreeIconClosedRtl {',
    'background-position: 0px -1px;',
  '}',

  '.blocklyTreeIconOpen {',
    'background-position: -16px -1px;',
  '}',

  '.blocklyTreeSelected>.blocklyTreeIconClosedLtr {',
    'background-position: -32px -17px;',
  '}',

  '.blocklyTreeSelected>.blocklyTreeIconClosedRtl {',
    'background-position: 0px -17px;',
  '}',

  '.blocklyTreeSelected>.blocklyTreeIconOpen {',
    'background-position: -16px -17px;',
  '}',

  '.blocklyTreeIconNone,',
  '.blocklyTreeSelected>.blocklyTreeIconNone {',
    'background-position: -48px -1px;',
  '}',

  '.blocklyTreeLabel {',
    'cursor: default;',
    'font-family: "Helvetica Neue", Helvetica, sans-serif;',
    'font-size: 16px;',
    'padding: 0 3px;',
    'vertical-align: middle;',
  '}',

  '.blocklyToolboxDelete .blocklyTreeLabel {',
    'cursor: url("<<<PATH>>>/handdelete.cur"), auto;',
  '}',

  '.blocklyTreeSelected .blocklyTreeLabel {',
    'color: #fff;',
  '}',

  '.blocklyDropDownDiv .goog-slider-horizontal {',
    'margin: 8px;',
    'height: 22px;',
    'width: 150px;',
    'position: relative;',
    'outline: none;',
    'border-radius: 11px;',
    'margin-bottom: 20px;',
  '}',

  '.blocklyDropDownDiv .goog-slider-horizontal .goog-slider-thumb {',
    'width: 26px;',
    'height: 26px;',
    'top: -1px;',
    'position: absolute;',
    'background-color: white;',
    'border-radius: 100%;',
    '-webkit-box-shadow: 0 0 0 4px rgba(0, 0, 0, 0.15);',
    '-moz-box-shadow: 0 0 0 4px rgba(0, 0, 0, 0.15);',
    'box-shadow: 0 0 0 4px rgba(0, 0, 0, 0.15);',
  '}',

  '.scratchEyedropper {',
    'background: none;',
    'outline: none;',
    'border: none;',
    'width: 100%;',
    'text-align: center;',
    'border-top: 1px solid $colour_valueReportBorder;',
    'padding-top: 5px;',
    'cursor: pointer;',
  '}',

  '.scratchColourPickerLabel {',
    'font-family: "Helvetica Neue", Helvetica, sans-serif;',
    'font-size: 0.65rem;',
    'color: $colour_valueReportForeground;',
    'margin: 8px;',
  '}',

  '.scratchColourPickerLabelText {',
    'font-weight: bold;',
  '}',

  '.scratchColourPickerReadout {',
    'margin-left: 10px;',
  '}',

  '.scratchMatrixButtonDiv {',
    'width: 50%;',
    'text-align: center;',
    'float: left;',
  '}',

  '.scratchNotePickerKeyLabel {',
    'font-family: "Helvetica Neue", Helvetica, sans-serif;',
    'font-size: 0.75rem;',
    'fill: $colour_blackText;',
    'pointer-events: none;',
  '}',

  /* Copied from: goog/css/menu.css */
  /*
   * Copyright 2009 The Closure Library Authors. All Rights Reserved.
   *
   * Use of this source code is governed by the Apache License, Version 2.0.
   * See the COPYING file for details.
   */

  /**
   * Standard styling for menus created by goog.ui.MenuRenderer.
   *
   * @author attila@google.com (Attila Bodis)
   */

  '.blocklyWidgetDiv .goog-menu {',
    'background: $colour_contextMenuBackground;',
    'border-color: $colour_contextMenuBorder;',
    'color: $colour_contextMenuForeground;',
    'border-style: solid;',
    'border-width: 1px;',
    'cursor: default;',
    'font: normal 13px "Helvetica Neue", Helvetica, sans-serif;',
    'margin: 0;',
    'outline: none;',
    'padding: 4px 0;',
    'position: absolute;',
    'overflow-y: auto;',
    'overflow-x: hidden;',
    'z-index: 20000;',  /* Arbitrary, but some apps depend on it... */
  '}',

  '.blocklyDropDownDiv .goog-menu {',
    'cursor: default;',
    'font: normal 13px "Helvetica Neue", Helvetica, sans-serif;',
    'outline: none;',
    'z-index: 20000;',  /* Arbitrary, but some apps depend on it... */
  '}',

  /* Copied from: goog/css/menuitem.css */
  /*
   * Copyright 2009 The Closure Library Authors. All Rights Reserved.
   *
   * Use of this source code is governed by the Apache License, Version 2.0.
   * See the COPYING file for details.
   */

  /**
   * Standard styling for menus created by goog.ui.MenuItemRenderer.
   *
   * @author attila@google.com (Attila Bodis)
   */

  /**
   * State: resting.
   *
   * NOTE(mleibman,chrishenry):
   * The RTL support in Closure is provided via two mechanisms -- "rtl" CSS
   * classes and BiDi flipping done by the CSS compiler.  Closure supports RTL
   * with or without the use of the CSS compiler.  In order for them not
   * to conflict with each other, the "rtl" CSS classes need to have the #noflip
   * annotation.  The non-rtl counterparts should ideally have them as well, but,
   * since .goog-menuitem existed without .goog-menuitem-rtl for so long before
   * being added, there is a risk of people having templates where they are not
   * rendering the .goog-menuitem-rtl class when in RTL and instead rely solely
   * on the BiDi flipping by the CSS compiler.  That's why we're not adding the
   * #noflip to .goog-menuitem.
   */
  '.blocklyWidgetDiv .goog-menuitem {',
    'font: normal 13px "Helvetica Neue", Helvetica, sans-serif;',
    'list-style: none;',
    'margin: 0;',
     /* 28px on the left for icon or checkbox; 7em on the right for shortcut. */
    'padding: 4px 7em 4px 28px;',
    'white-space: nowrap;',
  '}',

  '.blocklyDropDownDiv .goog-menuitem {',
    'color: $colour_text;',
    'font: normal 13px "Helvetica Neue", Helvetica, sans-serif;',
    'font-weight: bold;',
    'list-style: none;',
    'margin: 0;',
    'min-height: 24px;',
     /* 28px on the left for icon or checkbox; 7em on the right for shortcut. */
    'padding: 4px 7em 4px 28px;',
    'white-space: nowrap;',
  '}',

  /* BiDi override for the resting state. */
  /* #noflip */
  '.blocklyWidgetDiv .goog-menuitem.goog-menuitem-rtl, ',
  '.blocklyDropDownDiv .goog-menuitem.goog-menuitem-rtl {',
     /* Flip left/right padding for BiDi. */
    'padding-left: 7em;',
    'padding-right: 28px;',
  '}',

  /* If a menu doesn't have checkable items or items with icons, remove padding. */
  '.blocklyWidgetDiv .goog-menu-nocheckbox .goog-menuitem,',
  '.blocklyWidgetDiv .goog-menu-noicon .goog-menuitem, ',
  '.blocklyDropDownDiv .goog-menu-nocheckbox .goog-menuitem,',
  '.blocklyDropDownDiv .goog-menu-noicon .goog-menuitem { ',
    'padding-left: 12px;',
  '}',

  /*
   * If a menu doesn't have items with shortcuts, leave just enough room for
   * submenu arrows, if they are rendered.
   */
  '.blocklyWidgetDiv .goog-menu-noaccel .goog-menuitem, ',
  '.blocklyDropDownDiv .goog-menu-noaccel .goog-menuitem {',
    'padding-right: 20px;',
  '}',

  '.blocklyWidgetDiv .goog-menuitem-content ',
  '.blocklyDropDownDiv .goog-menuitem-content {',
    'color: #000;',
    'font: normal 13px "Helvetica Neue", Helvetica, sans-serif;',
  '}',

  /* State: disabled. */
  '.blocklyWidgetDiv .goog-menuitem-disabled .goog-menuitem-accel,',
  '.blocklyWidgetDiv .goog-menuitem-disabled .goog-menuitem-content, ',
  '.blocklyDropDownDiv .goog-menuitem-disabled .goog-menuitem-accel,',
  '.blocklyDropDownDiv .goog-menuitem-disabled .goog-menuitem-content {',
    'color: $colour_contextMenuDisabledForeground !important;',
  '}',

  '.blocklyWidgetDiv .goog-menuitem-disabled .goog-menuitem-icon, ',
  '.blocklyDropDownDiv .goog-menuitem-disabled .goog-menuitem-icon {',
    'opacity: 0.3;',
    '-moz-opacity: 0.3;',
    'filter: alpha(opacity=30);',
  '}',

  /* State: hover. */
  '.blocklyWidgetDiv .goog-menuitem-highlight,',
  '.blocklyWidgetDiv .goog-menuitem-hover {',
    'background-color: $colour_contextMenuActiveBackground;',
     /* Use an explicit top and bottom border so that the selection is visible',
      * in high contrast mode. */
    'border-color: $colour_contextMenuActiveBackground;',
    'border-style: dotted;',
    'border-width: 1px 0;',
    'padding-bottom: 3px;',
    'padding-top: 3px;',
  '}',

  '.blocklyDropDownDiv .goog-menuitem-highlight,',
  '.blocklyDropDownDiv .goog-menuitem-hover {',
    'background-color: $colour_menuHover;',
  '}',

  /* State: selected/checked. */
  '.blocklyWidgetDiv .goog-menuitem-checkbox,',
  '.blocklyWidgetDiv .goog-menuitem-icon, ',
  '.blocklyDropDownDiv .goog-menuitem-checkbox,',
  '.blocklyDropDownDiv .goog-menuitem-icon {',
    'background-repeat: no-repeat;',
    'height: 16px;',
    'left: 6px;',
    'position: absolute;',
    'right: auto;',
    'vertical-align: middle;',
    'width: 16px;',
  '}',

  '.blocklyWidgetDiv .goog-option-selected .goog-menuitem-checkbox,',
  '.blocklyWidgetDiv .goog-option-selected .goog-menuitem-icon,',
  '.blocklyDropDownDiv .goog-option-selected .goog-menuitem-checkbox,',
  '.blocklyDropDownDiv .goog-option-selected .goog-menuitem-icon {',
     /* Client apps may override the URL at which they serve the sprite. */
    'background: url(<<<PATH>>>/sprites.png) no-repeat -48px -16px !important;',
    'position: static;', /* Scroll with the menu. */
    'float: left;',
    'margin-left: -24px;',
  '}',

  /* BiDi override for the selected/checked state. */
  /* #noflip */
  '.blocklyWidgetDiv .goog-menuitem-rtl .goog-menuitem-checkbox,',
  '.blocklyWidgetDiv .goog-menuitem-rtl .goog-menuitem-icon,',
  '.blocklyDropDownDiv .goog-menuitem-rtl .goog-menuitem-checkbox,',
  '.blocklyDropDownDiv .goog-menuitem-rtl .goog-menuitem-icon {',
     /* Flip left/right positioning. */
     'float: right;',
     'margin-right: -24px;',
  '}',

  /* Keyboard shortcut ("accelerator") style. */
  '.blocklyWidgetDiv .goog-menuitem-accel, ',
  '.blocklyDropDownDiv .goog-menuitem-accel {',
    'color: #999;',
     /* Keyboard shortcuts are untranslated; always left-to-right. */
     /* #noflip */
    'direction: ltr;',
    'left: auto;',
    'padding: 0 6px;',
    'position: absolute;',
    'right: 0;',
    'text-align: right;',
  '}',

  /* BiDi override for shortcut style. */
  /* #noflip */
  '.blocklyWidgetDiv .goog-menuitem-rtl .goog-menuitem-accel, ',
  '.blocklyDropDownDiv .goog-menuitem-rtl .goog-menuitem-accel {',
     /* Flip left/right positioning and text alignment. */
    'left: 0;',
    'right: auto;',
    'text-align: left;',
  '}',

  /* Mnemonic styles. */
  '.blocklyWidgetDiv .goog-menuitem-mnemonic-hint, ',
  '.blocklyDropDownDiv .goog-menuitem-mnemonic-hint {',
    'text-decoration: underline;',
  '}',

  '.blocklyWidgetDiv .goog-menuitem-mnemonic-separator, ',
  '.blocklyDropDownDiv .goog-menuitem-mnemonic-separator {',
    'color: #999;',
    'font-size: 12px;',
    'padding-left: 4px;',
  '}',

  /* Copied from: goog/css/menuseparator.css */
  /*
   * Copyright 2009 The Closure Library Authors. All Rights Reserved.
   *
   * Use of this source code is governed by the Apache License, Version 2.0.
   * See the COPYING file for details.
   */

  /**
   * Standard styling for menus created by goog.ui.MenuSeparatorRenderer.
   *
   * @author attila@google.com (Attila Bodis)
   */

  '.blocklyWidgetDiv .goog-menuseparator, ',
  '.blocklyDropDownDiv .goog-menuseparator {',
    'border-top: 1px solid #ccc;',
    'margin: 4px 0;',
    'padding: 0;',
  '}',

  '.blocklyFlyoutCheckbox {',
    'fill: $colour_checkboxInactiveBackground;',
    'stroke: $colour_checkboxInactiveBorder;',
  '}',

  '.checked > .blocklyFlyoutCheckbox {',
    'fill: $colour_checkboxActiveBackground;',
    'stroke: $colour_checkboxActiveBorder;',
  '}',

  '.blocklyFlyoutCheckboxPath {',
    'fill: transparent;',
    'stroke: transparent;',
    'stroke-width: 3;',
    'stroke-linecap: round;',
    'stroke-linejoin: round;',
  '}',

  '.checked > .blocklyFlyoutCheckboxPath {',
    'stroke: $colour_checkboxCheck;',
  '}',

  '.scratchCategoryMenu {',
    'width: 60px;',
    'background: $colour_toolbox;',
    'color: $colour_toolboxText;',
    'font-size: .7rem;',
    'user-select: none;',
    '-webkit-user-select: none;',
    '-moz-user-select: none;',
    '-ms-user-select: none;',
  '}',

  '.scratchCategoryMenuHorizontal {',
    'width: 100%;',
    'height: 50px;',
    'background: $colour_toolbox;',
    'color: $colour_toolboxText;',
    'font-size: .7em;',
    'user-select: none;',
    '-webkit-user-select: none;',
    '-moz-user-select: none;',
    '-ms-user-select: none;',
  '}',

  '.scratchCategoryMenuHorizontal .scratchCategoryMenuRow {',
    'float: left;',
    'margin: 3px;',
  '}',

  '.scratchCategorySorting .scratchCategoryMenuItem {',
    'transform: translate(var(--category-drag-x, 0px), var(--category-drag-y, 0px));',
    'cursor: grabbing;',
  '}',
  ':root:not([data-tw-no-toolbox]) .scratchCategorySorting .scratchCategoryMenuRow:not(.scratchCategoryLifted) .scratchCategoryMenuItem {',
    'transition: transform 120ms ease-out;',
  '}',
  '.scratchCategoryLifted { position: relative; z-index: 1; }',
  '.scratchCategorySorting .scratchCategoryLifted .scratchCategoryMenuItem {',
    'transition: none; box-shadow: 0 3px 8px rgba(0,0,0,.24);',
    'background-color: var(--scratch-category-colour);',
  '}',

  '.scratchCategoryMenuItem {',
    'padding: 0.375rem 0px;',
    'cursor: pointer;',
    'text-align: center;',
  '}',

  '.scratchCategoryMenuHorizontal .scratchCategoryMenuItem {',
    'padding: 6px 5px;',
  '}',

  '.scratchCategoryMenuItem.categorySelected {',
    'background: $colour_toolboxSelected;',
  '}',

  '.scratchCategoryItemBubble {',
    'width: 1.25rem;',
    'height: 1.25rem;',
    'border: 1px solid;',
    'border-radius: 100%;',
    'margin: 0 auto 0.125rem;',
  '}',

  '.scratchCategoryItemIcon {',
    'width: 1.25rem;',
    'height: 1.25rem;',
    'margin: 0 auto 0.125rem;',
    'background-image: var(--scratch-category-icon-uri);',
    'background-size: 100%;',
    'background-repeat: no-repeat;',
    'background-position: center;',
  '}',

  '.scratchCategoryMenu:not(.scratchCategoryMenuVariant-modern-list) .scratchCategoryMenuItem.scratchCategoryHasIcon .scratchCategoryItemBubble {',
    'display: none;',
  '}',

  '.scratchCategoryMenu:not(.scratchCategoryMenuVariant-modern-list) .scratchCategoryItemBubble {',
    'position: static;',
    'left: auto;',
    'top: auto;',
    'width: 1.25rem;',
    'height: 1.25rem;',
    'margin: 0 auto 0.125rem;',
    'border: 1px solid;',
    'border-radius: 100%;',
    'z-index: auto;',
    'transition: none;',
  '}',

  '.scratchCategoryMenu:not(.scratchCategoryMenuVariant-modern-list) .scratchCategoryItemIcon {',
    'display: block;',
    'flex: none;',
    'position: static;',
    'z-index: auto;',
  '}',

  '.scratchCategoryMenuItem:hover {',
    'color: $colour_toolboxHover !important;',
  '}',

  '.scratchCategoryMenuVariant-modern-list {',
    'width: 100px !important;',
    'min-width: 100px;',
    'max-width: 100px;',
    'box-sizing: border-box;',
    'padding: 0;',
    'background: $colour_toolbox;',
    'color: $colour_toolboxText;',
    'font-size: 0.85rem;',
  '}',

  '.blocklyToolboxDivVariant-modern-list {',
    'width: 100px;',
  '}',

  '.blocklyFlyoutVariant-modern-list .blocklyFlyoutScrollbar .blocklyScrollbarBackground {',
    'opacity: 0.001;',
    'stroke: transparent;',
    'stroke-width: 10px;',
    'pointer-events: all;',
  '}',

  '.blocklyFlyoutVariant-modern-list .blocklyFlyoutScrollbar .blocklyScrollbarHandle {',
    'rx: 4px;',
  '}',

  '.scratchCategoryMenuVariant-modern-list .scratchCategoryMenuRow {',
    'width: calc(100% - 0.4em);',
    'margin: 0.1em 0.2em;',
  '}',

  '.scratchCategoryMenuVariant-modern-list .scratchCategoryMenuItem {',
    'display: flex;',
    'align-items: center;',
    'gap: 0.35em;',
    'width: 100%;',
    'box-sizing: border-box;',
    'min-height: 2em;',
    'height: auto;',
    'padding: 0 0.4em 0 0.45em;',
    'border-radius: 0.4em;',
    'text-align: left;',
    'color: $colour_toolboxText;',
    'position: relative;',
    'overflow: hidden;',
    'cursor: pointer;',
  '}',

  '.scratchCategoryMenuVariant-modern-list .scratchCategoryMenuItem:hover {',
    'background: transparent;',
    'color: $colour_toolboxHover !important;',
  '}',

  '.scratchCategoryMenuVariant-modern-list .scratchCategoryMenuItem.categorySelected {',
    'background: transparent;',
    'color: #ffffff !important;',
  '}',

  '.scratchCategoryMenuVariant-modern-list .scratchCategoryItemBubble {',
    'position: absolute;',
    'left: 0;',
    'top: 0;',
    'transform: none;',
    'width: 0.4em;',
    'height: 100%;',
    'margin: 0;',
    'border: 0;',
    'border-radius: 0.2em;',
    'z-index: 0;',
    'transition: width var(--blockly-modern-medium) var(--blockly-modern-ease), height var(--blockly-modern-medium) var(--blockly-modern-ease), border-radius var(--blockly-modern-medium) var(--blockly-modern-ease);',
  '}',

  '.scratchCategoryMenuVariant-modern-list .scratchCategoryMenuItem.categorySelected .scratchCategoryItemBubble {',
    'width: 100%;',
    'height: 100%;',
    'border-radius: 0.4em;',
  '}',

  '.scratchCategoryMenuVariant-modern-list .scratchCategoryItemIcon {',
    'flex: 0 0 1rem;',
    'width: 1rem;',
    'height: 1rem;',
    'margin: 0;',
    'background-image: var(--scratch-category-icon-uri);',
    'background-size: contain;',
    'background-repeat: no-repeat;',
    'background-position: center;',
    'position: relative;',
    'z-index: 1;',
  '}',

  '.scratchCategoryMenuVariant-modern-list .scratchCategoryMenuItem.scratchCategoryHasIcon .scratchCategoryItemIcon {',
    'display: none;',
  '}',

  '.scratchCategoryMenuVariant-modern-list .scratchCategoryMenuItem.scratchCategoryHasIcon.categorySelected .scratchCategoryItemIcon {',
    'display: block;',
  '}',

  '.scratchCategoryMenuVariant-modern-list .scratchCategoryMenuItemLabel {',
    'display: -webkit-box;',
    'flex: 1;',
    'min-width: 0;',
    'height: auto;',
    'font-size: 0.625rem;',
    'font-weight: 400;',
    'line-height: 1.1;',
    'padding-left: 0;',
    'margin-left: 0.35em;',
    'margin-right: 0.15em;',
    'text-decoration: none;',
    'white-space: normal;',
    'overflow: hidden;',
    'text-overflow: ellipsis;',
    'word-break: keep-all;',
    'overflow-wrap: normal;',
    '-webkit-box-orient: vertical;',
    '-webkit-line-clamp: 2;',
    'position: relative;',
    'z-index: 1;',
  '}',

  '.scratchCategoryMenuVariant-modern-list .scratchCategoryMenuItem.scratchCategoryHasIcon.categorySelected .scratchCategoryItemIcon + .scratchCategoryMenuItemLabel {',
    'margin-left: 0;',
  '}',

  '.scratchCategoryMenuVariant-modern-list .scratchCategoryMenuItem.categorySelected .scratchCategoryMenuItemLabel {',
    'font-weight: 700;',
    'text-decoration: none;',
  '}',

  '.blocklyFlyoutScrollTopBtn {',
    'cursor: pointer;',
    'pointer-events: all;',
    'opacity: 0.3;',
    'transform-origin: center;',
    'transition: opacity var(--blockly-modern-fast) var(--blockly-modern-ease);',
  '}',

  '.blocklyFlyoutScrollTopBtn circle {',
    'fill: rgba(255, 255, 255, 0.92);',
    'fill-opacity: 0.58;',
    'stroke: rgba(0, 0, 0, 0.10);',
    'stroke-width: 1;',
    'transition: fill-opacity var(--blockly-modern-fast) var(--blockly-modern-ease), stroke-opacity var(--blockly-modern-fast) var(--blockly-modern-ease);',
  '}',

  '.blocklyFlyoutScrollTopBtn:hover circle {',
    'fill-opacity: 0.8;',
    'stroke-opacity: 0.18;',
  '}',

  '.blocklyFlyoutScrollTopBtn path {',
    'fill: rgba(68, 68, 68, 0.84);',
  '}',

  '.blocklyFlyoutScrollTopBtn:hover {',
    'opacity: 0.82;',
  '}',

  '.blocklyFlyout:not(.blocklyFlyoutVariant-modern-list) .blocklyFlyoutScrollTopBtn {',
    'display: none;',
    'opacity: 0;',
  '}',

  ':root[data-tw-no-toolbox] :is(.blocklyToolboxDeleteOverlay, .blocklyFlyoutEdgeFade,',
    '.scratchCategoryMenuVariant-modern-list .scratchCategoryItemBubble, .blocklyFlyoutScrollTopBtn,',
    '.blocklyFlyoutScrollTopBtn circle) {',
    'transition: none !important;',
  '}',
  ''
];
