/**
 * @license
 * Visual Blocks Editor
 *
 * Copyright 2012 Google Inc.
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
 * @fileoverview Methods for graphically rendering a block as SVG.
 * @author fraser@google.com (Neil Fraser)
 */

import Blockly from './blockly_namespace.js';
import './block_svg.js';
import './scratch_blocks_utils.js';
import './utils.js';
import './block_render_svg_constants.js';
import {cornerTarget, renderBranchLip} from './branch_drag.js';

Blockly.BlockSvg.render = Blockly.BlockSvg.render || {};

/**
 * Change the colour of a block.
 */
Blockly.BlockSvg.prototype.updateColour = function() {
  var strokeColour = this.getColourTertiary();
  var renderShadowed = this.isShadow() &&
  !Blockly.scratchBlocksUtils.isShadowArgumentReporter(this);

  if (renderShadowed && this.parentBlock_) {
    // Pull shadow block stroke colour from parent block's tertiary if possible.
    strokeColour = this.parentBlock_.getColourTertiary();
    // Special case: if we contain a colour field, set to a special stroke colour.
    if (this.inputList[0] &&
        this.inputList[0].fieldRow[0] &&
        this.inputList[0].fieldRow[0] instanceof Blockly.FieldColourSlider) {
      strokeColour = Blockly.Colours.colourPickerStroke;
    }
  }

  // Render block stroke
  this.svgPath_.setAttribute('stroke', strokeColour);

  // Render block fill
  if (this.isGlowingBlock_ || renderShadowed) {
    // Use the block's shadow colour if possible.
    if (this.getShadowColour()) {
      var fillColour = this.getShadowColour();
    } else {
      var fillColour = this.getColourSecondary();
    }
  } else {
    var fillColour = this.getColour();
  }
  this.svgPath_.setAttribute('fill', fillColour);

  // Render opacity
  this.svgPath_.setAttribute('fill-opacity', this.getOpacity());

  // Update colours of input shapes.
  for (var i = 0, input; input = this.inputList[i]; i++) {
    if (input.outlinePath) {
      input.outlinePath.setAttribute('fill', this.getColourTertiary());
    }
  }

  // Render icon(s) if applicable
  var icons = this.getIcons();
  for (var i = 0; i < icons.length; i++) {
    icons[i].updateColour();
  }

  // Bump every dropdown to change its colour.
  for (var x = 0, input; input = this.inputList[x]; x++) {
    for (var y = 0, field; field = input.fieldRow[y]; y++) {
      field.setText(null);
    }
  }
};

/**
 * Visual effect to show that if the dragging block is dropped, this block will
 * be replaced.  If a shadow block it will disappear.  Otherwise it will bump.
 * @param {boolean} add True if highlighting should be added.
 */
Blockly.BlockSvg.prototype.highlightForReplacement = function(add) {
  if (add) {
    var replacementGlowFilterId = this.workspace.options.replacementGlowFilterId
      || 'blocklyReplacementGlowFilter';
    this.svgPath_.setAttribute('filter', 'url(#' + replacementGlowFilterId + ')');
    Blockly.utils.addClass(/** @type {!Element} */ (this.svgGroup_),
        'blocklyReplaceable');
  } else {
    this.svgPath_.removeAttribute('filter');
    Blockly.utils.removeClass(/** @type {!Element} */ (this.svgGroup_),
        'blocklyReplaceable');
  }
};

/**
 * Visual effect to show that if the dragging block is dropped it will connect
 * to this input.
 * @param {Blockly.Connection} conn The connection on the input to highlight.
 * @param {boolean} add True if highlighting should be added.
 */
Blockly.BlockSvg.prototype.highlightShapeForInput = function(conn, add) {
  var input = this.getInputWithConnection(conn);
  if (!input) {
    throw 'No input found for the connection';
  }
  if (!input.outlinePath) {
    return;
  }
  if (add) {
    var replacementGlowFilterId = this.workspace.options.replacementGlowFilterId
      || 'blocklyReplacementGlowFilter';
    input.outlinePath.setAttribute('filter',
        'url(#' + replacementGlowFilterId + ')');
    Blockly.utils.addClass(/** @type {!Element} */ (this.svgGroup_),
        'blocklyReplaceable');
  } else {
    input.outlinePath.removeAttribute('filter');
    Blockly.utils.removeClass(/** @type {!Element} */ (this.svgGroup_),
        'blocklyReplaceable');
  }
};

/**
 * Returns a bounding box describing the dimensions of this block
 * and any blocks stacked below it.
 * @return {!{height: number, width: number}} Object with height and width properties.
 */
Blockly.BlockSvg.prototype.getHeightWidth = function() {
  var height = this.height;
  var width = this.width;
  // Recursively add size of subsequent blocks.
  var nextBlock = this.getNextBlock();
  if (nextBlock) {
    var nextHeightWidth = nextBlock.getHeightWidth();
    height += nextHeightWidth.height;
    height -= Blockly.BlockSvg.NOTCH_HEIGHT; // Exclude height of connected notch.
    width = Math.max(width, nextHeightWidth.width);
  }
  return {height: height, width: width};
};

// This is set below by "render" reference that till I write documentation.
Blockly.BlockSvg.prototype.statementInputEdgeWidth_ = null;

Blockly.BlockSvg.prototype.renderStatementPreview = function(preview) {
  this.render(!preview.dragged, preview);
};

/**
 * Render the block.
 * Lays out and reflows a block based on its contents and settings.
 * @param {boolean=} opt_bubble If false, just render this block.
 *   If true, also render block's parent, grandparent, etc.  Defaults to true.
 * @param {Object=} preview Temporary dimensions for a statement input.
 */
Blockly.BlockSvg.prototype.render = function(opt_bubble, preview) {
  Blockly.Field.startCache();
  this.rendered = true;

  if (this.statementInputEdgeWidth_ == null) {
    this.statementInputEdgeWidth_ = Blockly.BlockSvg.STATEMENT_INPUT_EDGE_WIDTH;
  }

  var cursorX = Blockly.BlockSvg.SEP_SPACE_X;
  if (this.RTL) {
    cursorX = -cursorX;
  }
  // Move the icons into position.
  var icons = this.getIcons();
  var scratchCommentIcon = null;
  for (var i = 0; i < icons.length; i++) {
    if (icons[i] instanceof Blockly.ScratchBlockComment) {
      // Don't render scratch block comment icon until
      // after the inputs
      scratchCommentIcon = icons[i];
    } else {
      cursorX = icons[i].renderIcon(cursorX);
    }
  }
  cursorX += this.RTL ?
      Blockly.BlockSvg.SEP_SPACE_X : -Blockly.BlockSvg.SEP_SPACE_X;
  // If there are no icons, cursorX will be 0, otherwise it will be the
  // width that the first label needs to move over by.

  // If this is an extension reporter block, add a horizontal offset.
  if (this.shouldRenderExtensionBlockIcons_() && this.outputConnection) {
    cursorX += this.RTL ?
      -Blockly.BlockSvg.GRID_UNIT : Blockly.BlockSvg.GRID_UNIT;
  }

  var inputRows = this.renderCompute_(cursorX, preview);

  this.renderDraw_(cursorX, inputRows);
  if (preview?.dragged) {
    // Move children visually with the outline. Hit testing still uses the
    // connections at drag start plus the pointer delta until the drop.
    this.getConnections_(false).forEach(function(conn) {
      if (conn.isSuperior() && conn.targetConnection) {
        var from = conn.offsetInBlock_;
        var to = conn.targetConnection.offsetInBlock_;
        conn.targetBlock().translate(from.x - to.x, from.y - to.y);
      }
    });
  } else {
    this.renderMoveConnections_();
  }

  this.renderClassify_();

  // Position the Scratch Block Comment Icon at the end of the block
  if (scratchCommentIcon) {
    var iconX = this.RTL ? -inputRows.rightEdge : inputRows.rightEdge;
    var inputMarginY = inputRows[0].height / 2;
    scratchCommentIcon.renderIcon(iconX, inputMarginY);
  }

  if (opt_bubble !== false) {
    // Render all blocks above this one (propagate a reflow).
    var parentBlock = this.getParent();
    if (parentBlock) {
      parentBlock.render(true);
    } else {
      // Top-most block.  Fire an event to allow scrollbars to resize.
      Blockly.resizeSvgContents(this.workspace);
    }
  }
  Blockly.Field.stopCache();

  this.updateIntersectionObserver();
};

/**
 * Whether extension-leading block icons should be rendered for this block.
 * @return {boolean} True when extension icon rendering is enabled for this block.
 * @private
 */
Blockly.BlockSvg.prototype.shouldRenderExtensionBlockIcons_ = function() {
  return this.isScratchExtension &&
      (Blockly.FeatureFlags || {}).enableExtensionBlockIconURIs !== false;
};

/**
 * Whether this field is the leading extension icon/separator pair.
 * @param {!Blockly.Input} input The input containing the field.
 * @param {!Blockly.Field} field The field being inspected.
 * @param {number} fieldIndex Index of the field inside the input row.
 * @return {boolean} True if this field should be hidden with the feature flag.
 * @private
 */
Blockly.BlockSvg.prototype.isHiddenExtensionLeadingField_ = function(input, field, fieldIndex) {
  if (this.shouldRenderExtensionBlockIcons_()) {
    return false;
  }
  if (!this.isScratchExtension || !this.inputList || !this.inputList.length ||
      input !== this.inputList[0]) {
    return false;
  }
  if (fieldIndex === 0 && field instanceof Blockly.FieldImage) {
    return true;
  }
  if (fieldIndex === 1 && field instanceof Blockly.FieldVerticalSeparator) {
    return true;
  }
  return false;
};

/**
 * Render a list of fields starting at the specified location.
 * @param {!Array.<!Blockly.Field>} fieldList List of fields.
 * @param {number} cursorX X-coordinate to start the fields.
 * @param {number} cursorY Y-coordinate around which fields are centered.
 * @return {number} X-coordinate of the end of the field row (plus a gap).
 * @private
 */
Blockly.BlockSvg.prototype.renderFields_ = function(fieldList, cursorX,
    cursorY) {
  if (this.RTL) {
    cursorX = -cursorX;
  }
  var input = this.inputList && this.inputList.length ? this.inputList[0] : null;
  for (var t = 0, field; field = fieldList[t]; t++) {
    var root = field.getSvgRoot();
    if (!root) {
      continue;
    }
    if (this.isHiddenExtensionLeadingField_(input, field, t)) {
      root.setAttribute('display', 'none');
      continue;
    } else {
      root.removeAttribute('display');
    }
    // In blocks with a notch, fields should be bumped to a min X,
    // to avoid overlapping with the notch. Label and image fields are
    // excluded.
    if (this.previousConnection && !(field instanceof Blockly.FieldLabel) &&
        !(field instanceof Blockly.FieldImage)) {
      cursorX = this.RTL ?
        Math.min(cursorX, -Blockly.BlockSvg.INPUT_AND_FIELD_MIN_X) :
        Math.max(cursorX, Blockly.BlockSvg.INPUT_AND_FIELD_MIN_X);
    }
    // Offset the field upward by half its height.
    // This vertically centers the fields around cursorY.
    var yOffset = -field.getSize().height / 2;

    // If this is an extension block, and this field is the first field, and
    // it is an image field, and this block has a previous connection, bump
    // the image down by one grid unit to align it vertically.
    if (this.shouldRenderExtensionBlockIcons_() &&
        (field === this.inputList[0].fieldRow[0])
        && (field instanceof Blockly.FieldImage) && this.previousConnection) {
      yOffset += Blockly.BlockSvg.GRID_UNIT;
    }

    // If this is an extension hat block, adjust the height of the vertical
    // separator without adjusting the field height. The effect is to move
    // the bottom end of the line up one grid unit.
    if (this.shouldRenderExtensionBlockIcons_() &&
        !this.previousConnection && this.nextConnection &&
        field instanceof Blockly.FieldVerticalSeparator) {
      field.setLineHeight(Blockly.BlockSvg.ICON_SEPARATOR_HEIGHT -
          Blockly.BlockSvg.GRID_UNIT);
    }

    var translateX, translateY;
    var scale = '';
    if (this.RTL) {
      cursorX -= field.renderSep + field.renderWidth;
      translateX = cursorX;
      translateY = cursorY + yOffset;
      if (field.renderWidth) {
        cursorX -= Blockly.BlockSvg.SEP_SPACE_X;
      }
    } else {
      translateX = cursorX + field.renderSep;
      translateY = cursorY + yOffset;
      if (field.renderWidth) {
        cursorX += field.renderSep + field.renderWidth +
            Blockly.BlockSvg.SEP_SPACE_X;
      }
    }
    if (this.RTL &&
        field instanceof Blockly.FieldImage &&
        field.getFlipRTL()) {
      scale = 'scale(-1 1)';
      translateX += field.renderWidth;
    }

    root.setAttribute('transform',
        'translate(' + translateX + ', ' + translateY + ') ' + scale);

    // Fields are invisible on insertion marker.
    if (this.isInsertionMarker()) {
      root.setAttribute('display', 'none');
    }
  }
  return this.RTL ? -cursorX : cursorX;
};

/**
 * Computes the height and widths for each row and field.
 * @param {number} iconWidth Offset of first row due to icons.
 * @param {Object=} preview Temporary dimensions for a statement input.
 * @return {!Array.<!Array.<!Object>>} 2D array of objects, each containing
 *     position information.
 * @private
 */
Blockly.BlockSvg.prototype.renderCompute_ = function(iconWidth, preview) {
  var inputList = this.inputList;
  var inputRows = [];
  // Block will be drawn from 0 (left edge) to rightEdge, in px.
  inputRows.rightEdge = 0;
  // Drawn from 0 to bottomEdge vertically.
  inputRows.bottomEdge = 0;
  var fieldValueWidth = 0;  // Width of longest external value field.
  var fieldStatementWidth = 0;  // Width of longest statement field.
  var hasValue = false;
  var hasDummy = false;
  var lastType = undefined;

  // TODO: We are kinda cheating by doing this.
  // In Scratch, the check is done much later while
  // processing each statement individually.
  var hasStatementInput = !!this.inputList.filter(input => input.type == 3).length > 0;
  var hasStackConnection = !!(this.previousConnection || this.nextConnection);
  this.hasStatementInput = hasStatementInput;
  this.hasStackConnection = hasStackConnection;

  // Previously created row, for special-casing row heights on C- and E- shaped blocks.
  var previousRow;
  var forceSeparateRows = !this.getInputsInline();
  for (var i = 0, input; input = inputList[i]; i++) {
    if (!input.isVisible()) {
      continue;
    }
    var isSecondInputOnProcedure = this.type == 'procedures_definition' &&
        lastType && lastType == Blockly.NEXT_STATEMENT;
    var startsNewInlineRow = !!input.forceNewRow && inputRows.length > 0;
    var row;
    // Don't create a new row for the second dummy input on a procedure block.
    // See github.com/LLK/scratch-blocks/issues/1658
    // In all other cases, statement and value inputs catch all preceding dummy
    // inputs, and cause a line break before following inputs.
    if (forceSeparateRows || (!isSecondInputOnProcedure &&
        (!lastType || lastType == Blockly.NEXT_STATEMENT ||
        input.type == Blockly.NEXT_STATEMENT || startsNewInlineRow))) {
      lastType = input.type;
      row = this.createRowForInput_(input);
      inputRows.push(row);
    } else {
      row = inputRows[inputRows.length - 1];
    }
    row.push(input);

    // Compute minimum dimensions for this input.
    input.renderHeight = this.computeInputHeight_(inputRows, row, previousRow);
    input.renderWidth = this.computeInputWidth_(input);

    // If the input is a statement input, determine if a notch
    // should be drawn at the inner bottom of the C.
    row.statementNotchAtBottom = true;
    if (input.connection && input.connection.type === Blockly.NEXT_STATEMENT) {
      var linkedBlock = input.connection.targetBlock();
      if (linkedBlock && !linkedBlock.lastConnectionInStack()) {
        row.statementNotchAtBottom = false;
      }
    }

    // Expand input size.
    if (input.connection) {
      var linkedBlock = input.connection.targetBlock();
      var paddedHeight = 0;
      var paddedWidth = 0;
      if (linkedBlock) {
        // A block is connected to the input - use its size.
        var bBox = linkedBlock.getHeightWidth();
        paddedHeight = bBox.height;
        paddedWidth = bBox.width;
      } else {
        // No block connected - use the size of the rendered empty input shape.
        paddedHeight = Blockly.BlockSvg.INPUT_SHAPE_HEIGHT;
      }
      if (input.connection.type === Blockly.INPUT_VALUE) {
        paddedHeight += 2 * Blockly.BlockSvg.INLINE_PADDING_Y;
      }
      if (input.connection.type === Blockly.NEXT_STATEMENT) {
        // Subtract height of notch, only if the last block in the stack has a next connection.
        if (row.statementNotchAtBottom) {
          paddedHeight -= Blockly.BlockSvg.NOTCH_HEIGHT;
        }

      }
      input.renderHeight = Math.max(input.renderHeight, paddedHeight);
      input.renderWidth = Math.max(input.renderWidth, paddedWidth);
      if (preview && preview.input === input) {
        input.renderHeight = preview.height;
        row.statementNotchAtBottom = preview.notch;
      }
    }
    row.height = Math.max(row.height, input.renderHeight);

    input.fieldWidth = 0;
    if (inputRows.length == 1) {
      // The first row gets shifted to accommodate any icons.
      input.fieldWidth += this.RTL ? -iconWidth : iconWidth;
    }
    var previousFieldEditable = false;
    var hasVisibleField = false;
    for (var j = 0, field; field = input.fieldRow[j]; j++) {
      if (this.isHiddenExtensionLeadingField_(input, field, j)) {
        field.renderWidth = 0;
        field.renderSep = 0;
        continue;
      }
      if (hasVisibleField) {
        input.fieldWidth += Blockly.BlockSvg.SEP_SPACE_X;
      }
      // Get the dimensions of the field.
      var fieldSize = field.getSize();
      field.renderWidth = fieldSize.width;
      field.renderSep = (previousFieldEditable && field.EDITABLE) ?
          Blockly.BlockSvg.SEP_SPACE_X : 0;
      // See github.com/LLK/scratch-blocks/issues/1658
      if (!isSecondInputOnProcedure) {
        input.fieldWidth += field.renderWidth + field.renderSep;
      }
      row.height = Math.max(row.height, fieldSize.height);
      previousFieldEditable = field.EDITABLE;
      hasVisibleField = true;
    }

    if (row.type != Blockly.BlockSvg.INLINE) {
      if (row.type == Blockly.NEXT_STATEMENT) {
        fieldStatementWidth = Math.max(fieldStatementWidth, input.fieldWidth);
      } else {
        if (row.type == Blockly.INPUT_VALUE) {
          hasValue = true;
        } else if (row.type == Blockly.DUMMY_INPUT) {
          hasDummy = true;
        }
        fieldValueWidth = Math.max(fieldValueWidth, input.fieldWidth);
      }
    }
    previousRow = row;
  }
  // Compute padding for output blocks.
  // Data is attached to the row.
  this.computeOutputPadding_(inputRows);
  // Compute the statement edge.
  // This is the width of a block where statements are nested.
  inputRows.statementEdge = this.statementInputEdgeWidth_ +
      fieldStatementWidth;

  // Compute the preferred right edge.
  inputRows.rightEdge = this.computeRightEdge_(inputRows.rightEdge,
      hasStatementInput);

  // Bottom edge is sum of row heights
  for (var i = 0; i < inputRows.length; i++) {
    inputRows.bottomEdge += inputRows[i].height;
  }

  inputRows.hasValue = hasValue;
  inputRows.hasDummy = hasDummy;
  return inputRows;
};

/**
 * Compute the minimum width of this input based on the connection type and
 * outputs.
 * @param {!Blockly.Input} input The input to measure.
 * @return {number} the computed width of this input.
 * @private
 */
Blockly.BlockSvg.prototype.computeInputWidth_ = function(input) {
  // Empty input shape widths.
  if (input.type == Blockly.INPUT_VALUE &&
      (!input.connection || !input.connection.isConnected())) {
    const outputShape = input.connection.getOutputShape();
    switch (outputShape) {
      case Blockly.OUTPUT_SHAPE_VECTOR:
        return Blockly.BlockSvg.INPUT_SHAPE_SQUARE_WIDTH;
      case Blockly.OUTPUT_SHAPE_SQUARE:
        return Blockly.BlockSvg.INPUT_SHAPE_SQUARE_WIDTH;
      case Blockly.OUTPUT_SHAPE_ROUND:
        return Blockly.BlockSvg.INPUT_SHAPE_ROUND_WIDTH;
      case Blockly.OUTPUT_SHAPE_HEXAGONAL:
        return Blockly.BlockSvg.INPUT_SHAPE_HEXAGONAL_WIDTH;
      case Blockly.OUTPUT_SHAPE_OBJECT:
        return Blockly.BlockSvg.INPUT_SHAPE_OBJECT_WIDTH;
      default:
        if (Blockly.CustomShapes.has(outputShape)) {
          return Blockly.CustomShapes.get(outputShape).width;
        }
        return 0;
    }
  } else {
    return 0;
  }
};

/**
 * Compute the minimum height of this input.
 * @param {!Blockly.Input} inputRows The input to measure.
 * @param {!Object} row The row of the block that is currently being measured.
 * @param {!Object} previousRow The previous row of the block, which was just
 *     measured.
 * @return {number} the computed height of this input.
 * @private
 */
Blockly.BlockSvg.prototype.computeInputHeight_ = function(input, row,
    previousRow) {
  if (this.inputList.length === 1 && this.outputConnection &&
      (this.isShadow() &&
      !Blockly.scratchBlocksUtils.isShadowArgumentReporter(this))) {
    // "Lone" field blocks are smaller.
    return Blockly.BlockSvg.MIN_BLOCK_Y_SINGLE_FIELD_OUTPUT;
  } else if (row.type == Blockly.NEXT_STATEMENT) {
    // Statement input.
    return Blockly.BlockSvg.MIN_STATEMENT_INPUT_HEIGHT;
  } else if (this.outputConnection) {
    // If this is an extension reporter block, make it taller.
    if (this.shouldRenderExtensionBlockIcons_()) {
      return Blockly.BlockSvg.MIN_BLOCK_Y_REPORTER + 2 * Blockly.BlockSvg.GRID_UNIT;
    }

    if (this.hasStackConnection || this.hasStatementInput) {
      // Modern blockly uses the minimum block Y when calculating
      // the height of reporters with stack connections.
      return Blockly.BlockSvg.MIN_BLOCK_Y;
    } else {
      // All other reporters.
      return Blockly.BlockSvg.MIN_BLOCK_Y_REPORTER;
    }
  } else if (previousRow && previousRow.type == Blockly.NEXT_STATEMENT) {
    // Extra row for below statement input.
    return Blockly.BlockSvg.EXTRA_STATEMENT_ROW_Y;
  } else {
    // If this is an extension block, and it has a previous connection,
    // make it taller.
    if (this.shouldRenderExtensionBlockIcons_() && this.previousConnection) {
      return Blockly.BlockSvg.MIN_BLOCK_Y + 2 * Blockly.BlockSvg.GRID_UNIT;
    }
    // All other blocks.
    return Blockly.BlockSvg.MIN_BLOCK_Y;
  }
};

/**
 * Create a row for an input and associated fields.
 * @param {!Blockly.Input} input The input that the row is based on.
 * @return {!Object} The new row, with the correct type and default sizing info.
 */
Blockly.BlockSvg.prototype.createRowForInput_ = function(input) {
  // Create new row.
  var row = [];
  if (input.type != Blockly.NEXT_STATEMENT) {
    row.type = Blockly.BlockSvg.INLINE;
  } else {
    row.type = input.type;
  }
  row.height = 0;
  // Default padding for a block: same as separators between fields/inputs.
  row.paddingStart = Blockly.BlockSvg.SEP_SPACE_X;
  row.paddingEnd = Blockly.BlockSvg.SEP_SPACE_X;
  return row;
};

/**
 * Compute the preferred right edge of the block.
 * @param {number} curEdge The previously calculated right edge.
 * @param {boolean} hasStatement Whether this block has a statement input.
 * @return {number} The preferred right edge of the block.
 */
Blockly.BlockSvg.prototype.computeRightEdge_ = function(curEdge, hasStatement) {
  var edge = curEdge;
  if (this.previousConnection || this.nextConnection || hasStatement) {
    // Blocks with notches
    edge = Math.max(edge, Blockly.BlockSvg.MIN_BLOCK_X);
  } else if (this.outputConnection) {
    if (this.isShadow() &&
        !Blockly.scratchBlocksUtils.isShadowArgumentReporter(this)) {
      // Single-fields
      edge = Math.max(edge, Blockly.BlockSvg.MIN_BLOCK_X_SHADOW_OUTPUT);
    } else {
      // Reporters
      edge = Math.max(edge, Blockly.BlockSvg.MIN_BLOCK_X_OUTPUT);
    }
  }
  if (hasStatement) {
    // Statement blocks (C- or E- shaped) have a longer minimum width.
    edge = Math.max(edge, Blockly.BlockSvg.MIN_BLOCK_X_WITH_STATEMENT);
    if (this.outputConnection) {
      edge = edge + this.statementInputEdgeWidth_;
    }
  }

  // Ensure insertion markers are at least insertionMarkerMinWidth_ wide.
  if (this.insertionMarkerMinWidth_ > 0) {
    edge = Math.max(edge, this.insertionMarkerMinWidth_);
  }
  return edge;
};

/**
 * For a block with output,
 * determine start and end padding, based on connected inputs.
 * Padding will depend on the shape of the output, the shape of the input,
 * and possibly the size of the input.
 * @param {!Array.<!Array.<!Object>>} inputRows Partially calculated rows.
 */
Blockly.BlockSvg.prototype.computeOutputPadding_ = function(inputRows) {
  // Only apply to blocks with outputs and not single fields (shadows).
  if (!this.getOutputShape() || !this.outputConnection ||
      (this.isShadow() &&
      !Blockly.scratchBlocksUtils.isShadowArgumentReporter(this))) {
    return;
  }
  // Blocks with outputs must have single row to be padded.
  if (inputRows.length > 1) {
    return;
  }
  if (!inputRows.length || !inputRows[0] || !inputRows[0].length) {
    return;
  }
  var maxAdditionalPadding = this.hasStatementInput ?
      Blockly.BlockSvg.MAX_INLINE_BLOCK_EDGE_SHAPE_WIDTH :
      Blockly.BlockSvg.MAX_EDGE_SHAPE_WIDTH;
  var clampAdditionalPadding = function(padding) {
    if (!isFinite(maxAdditionalPadding)) {
      return padding;
    }
    return Math.min(padding, maxAdditionalPadding);
  };
  var getConnectionShape = function(input) {
    var inputConnection = input.connection;
    if (!inputConnection.targetConnection) {
      return inputConnection.getOutputShape();
    }
    return inputConnection.targetConnection.getSourceBlock().getOutputShape();
  };
  var getTallFieldPadding = function(field, shape) {
    if (!field || shape == Blockly.OUTPUT_SHAPE_SQUARE) {
      return 0;
    }
    var isMultiline = field.getText && field.getText().indexOf('\n') !== -1;
    if (!isMultiline) {
      return 0;
    }
    var extra = Math.max(0,
        field.getSize().height - Blockly.BlockSvg.MIN_BLOCK_Y_REPORTER) / 2;
    return clampAdditionalPadding(extra);
  };
  var blockHasMultilineTextField = function(block) {
    if (!block || !block.inputList) {
      return false;
    }
    for (var inputIndex = 0; inputIndex < block.inputList.length; inputIndex++) {
      var input = block.inputList[inputIndex];
      if (!input || !input.fieldRow) {
        continue;
      }
      for (var fieldIndex = 0; fieldIndex < input.fieldRow.length; fieldIndex++) {
        var field = input.fieldRow[fieldIndex];
        if (field && field.getText && field.getText().indexOf('\n') !== -1) {
          return true;
        }
      }
    }
    return false;
  };
  var getTallInputPadding = function(input, shape) {
    if (!input || !input.connection) {
      return 0;
    }
    if (shape == Blockly.OUTPUT_SHAPE_SQUARE) {
      return 0;
    }
    if (!input.connection.targetConnection) {
      return 0;
    }
    var connectedBlock = input.connection.targetConnection.getSourceBlock();
    if (!blockHasMultilineTextField(connectedBlock)) {
      return 0;
    }
    var extra = Math.max(0,
        input.renderHeight - Blockly.BlockSvg.MIN_BLOCK_Y_REPORTER) / 2;
    return clampAdditionalPadding(extra);
  };
  var row = inputRows[0];
  var shape = this.getOutputShape();
  var shapePadding = Blockly.BlockSvg.SHAPE_IN_SHAPE_PADDING[shape];
  if (!shapePadding) {
    return;
  }
  var getPadding = function(targetShape) {
    if (Object.prototype.hasOwnProperty.call(shapePadding, targetShape)) {
      return shapePadding[targetShape];
    }
    return shapePadding[Blockly.OUTPUT_SHAPE_ROUND] || 0;
  };
  var tallestConnectedInputPadding = 0;
  for (var inputPadIndex = 0; inputPadIndex < row.length; inputPadIndex++) {
    tallestConnectedInputPadding = Math.max(
        tallestConnectedInputPadding,
        getTallInputPadding(row[inputPadIndex], shape));
  }
  // Reset any padding: it's about to be set.
  row.paddingStart = 0;
  row.paddingEnd = 0;
  // Start row padding: based on first input or first field.
  var firstInput = row[0];
  var firstField = firstInput.fieldRow[0];
  var firstConnectedInput = null;
  for (var startIndex = 0; startIndex < row.length; startIndex++) {
    if (row[startIndex].connection) {
      firstConnectedInput = row[startIndex];
      break;
    }
  }
  var otherShape;
  // In checking the left/start side, a field takes precedence over any input.
  // That's because a field will be rendered before any value input.
  if (firstField) {
    otherShape = 0; // Field comes first in the row.
    row.paddingStart += getTallFieldPadding(firstField, shape);
  } else {
    // Value input comes first in the row.
    otherShape = getConnectionShape(firstInput);
    row.paddingStart += getTallInputPadding(firstInput, shape);
  }
  if (firstConnectedInput && firstConnectedInput !== firstInput) {
    row.paddingStart += getTallInputPadding(firstConnectedInput, shape);
  }
  row.paddingStart += getPadding(otherShape);
  // End row padding: based on last input or last field.
  var lastInput = row[row.length - 1];
  var lastField = lastInput.fieldRow[lastInput.fieldRow.length - 1];
  var lastConnectedInput = null;
  for (var i = row.length - 1; i >= 0; i--) {
    if (row[i].connection) {
      lastConnectedInput = row[i];
      break;
    }
  }
  // In checking the right/end side, any value input takes precedence over any field.
  // That's because fields are rendered before inputs...the last item
  // in the row will be an input, if one exists.
  if (lastInput.connection) {
    // Value input last in the row.
    otherShape = getConnectionShape(lastInput);
    row.paddingEnd += getTallInputPadding(lastInput, shape);
  } else {
    // No input in this row - mark as field.
    otherShape = 0;
    row.paddingEnd += getTallFieldPadding(lastField, shape);
  }
  if (lastConnectedInput && lastConnectedInput !== lastInput) {
    row.paddingEnd += getTallInputPadding(lastConnectedInput, shape);
  }
  row.paddingEnd += getPadding(otherShape);

  // Keep both sides large enough for the tallest connected input.
  row.paddingStart = Math.max(row.paddingStart, tallestConnectedInputPadding);
  row.paddingEnd = Math.max(row.paddingEnd, tallestConnectedInputPadding);
};

/**
 * Draw the path of the block.
 * Move the fields to the correct locations.
 * @param {number} iconWidth Offset of first row due to icons.
 * @param {!Array.<!Array.<!Object>>} inputRows 2D array of objects, each
 *     containing position information.
 * @private
 */
Blockly.BlockSvg.prototype.renderDraw_ = function(iconWidth, inputRows) {
  var joinStackCorners = !!((Blockly.FeatureFlags || {}).enableJoinedStackCorners);
  var isSubstackStartConnection = function(connection) {
    if (!connection || !connection.getSourceBlock) {
      return false;
    }
    var sourceBlock = connection.getSourceBlock();
    if (!sourceBlock || !sourceBlock.inputList) {
      return false;
    }
    for (var i = 0; i < sourceBlock.inputList.length; i++) {
      var input = sourceBlock.inputList[i];
      if (input && input.type == Blockly.NEXT_STATEMENT &&
          input.connection == connection) {
        return true;
      }
    }
    return false;
  };
  var previousTargetConnection = cornerTarget(this.previousConnection);
  var nextTargetConnection = cornerTarget(this.nextConnection);
  var previousIsSubstackStart = isSubstackStartConnection(previousTargetConnection);
  this.joinTopCornersWithStack_ = joinStackCorners && !!(
    previousTargetConnection) && !previousIsSubstackStart;
  this.joinBottomCornersWithStack_ = joinStackCorners && !!(
    nextTargetConnection);

  this.startHat_ = false;
  // Should the top left corners be rounded or square?
  // Currently, it is squared only if it's a hat.
  this.squareTopLeftCorner_ = false;
  if ((!this.outputConnection && !this.previousConnection) || this.susCapBoi_) {
    // No output or previous connection.
    this.squareTopLeftCorner_ = true;
    this.startHat_ = true;
    inputRows.rightEdge = Math.max(inputRows.rightEdge, 100);
  }

  // Amount of space to skip drawing the top and bottom,
  // to make room for the left and right to draw shapes (curves or angles).
  this.edgeShapeHeight_ = 0;
  this.edgeShapeWidth_ = 0;
  this.edgeShape_ = null;
  if (this.outputConnection) {
    // Width of the curve/pointy-curve
    var shape = this.getOutputShape();
    if (shape !== Blockly.OUTPUT_SHAPE_SQUARE) {
      this.edgeShapeHeight_ = inputRows.bottomEdge / 2;
      var maxEdgeShapeWidth = Blockly.BlockSvg.MAX_EDGE_SHAPE_WIDTH;

      // hack to fix the padding on inline blocks.
      // in an ideal world, the first part would stay and the second part would die in a fire.
      if (this.hasStatementInput && this.outputConnection) {
        maxEdgeShapeWidth = Blockly.BlockSvg.MAX_INLINE_BLOCK_EDGE_SHAPE_WIDTH;

        this.edgeShapeHeight_ += (inputRows.filter(input => input.type == 3).length + 1) *
          (Blockly.BlockSvg.STATEMENT_INPUT_INNER_SPACE +
          (2 * Blockly.BlockSvg.CORNER_RADIUS - (Blockly.BlockSvg.CORNER_RADIUS - 4)));

        this.edgeShapeHeight_ -= inputRows.filter(input => input.type == -1).length *
          (Blockly.BlockSvg.STATEMENT_INPUT_INNER_SPACE +
          (2 * Blockly.BlockSvg.CORNER_RADIUS - (Blockly.BlockSvg.CORNER_RADIUS - 4)));
      }

      this.edgeShapeWidth_ = Math.min(this.edgeShapeHeight_, maxEdgeShapeWidth);
      this.edgeShape_ = shape;
      this.squareTopLeftCorner_ = true;
    }
  }

  if (this.outputConnection) {
    inputRows.statementEdge += this.edgeShapeWidth_;
  }

  // Assemble the block's path.
  var steps = [];

  this.renderDrawTop_(steps, inputRows.rightEdge);
  var above = this.joinTopCornersWithStack_ ? previousTargetConnection.getSourceBlock() : null;
  var below = this.joinBottomCornersWithStack_ ? nextTargetConnection.getSourceBlock() : null;
  var cursorY = this.renderDrawRight_(steps, inputRows, iconWidth, above, below);
  if (this.previewStackExtraHeight_) {
    steps.push('v', this.previewStackExtraHeight_);
    cursorY += this.previewStackExtraHeight_;
  }
  this.renderDrawBottom_(steps, cursorY);
  renderBranchLip(this, cursorY);
  this.renderDrawLeft_(steps);

  var pathString = steps.join(' ');
  this.svgPath_.setAttribute('d', pathString);

  if (this.RTL) {
    // Mirror the block's path.
    // This is awesome.
    this.svgPath_.setAttribute('transform', 'scale(-1 1)');
  }

  // Renders bubble up, not down. A width edit here can also expose (or
  // cover) the top corner of the next block, which otherwise stays stale.
  if (below && below.rendered && Number.isFinite(below.stackTopEdge_) &&
      below.flattenTopRightCornerWithStack_ !==
      Blockly.BlockSvg.shouldFlattenStackEdge_(below.stackTopEdge_, this.stackBottomEdge_)) {
    const visualOnly = nextTargetConnection !== this.nextConnection.targetConnection;
    below.render(false, visualOnly ? {dragged: true} : undefined);
  }
};

// Only join identical edges, or the shorter edge at a distinct width step.
Blockly.BlockSvg.shouldFlattenStackEdge_ = function(edge, neighborEdge) {
  var delta = neighborEdge - edge;
  return Math.abs(delta) < 0.001 ||
      (delta > 0 && delta >= 2 * Blockly.BlockSvg.CORNER_RADIUS);
};

/**
 * Give the block an attribute 'data-shapes' that lists its shape[s], and an
 *     attribute 'data-category' with its category.
 * @private
 */
Blockly.BlockSvg.prototype.renderClassify_ = function() {
  var shapes = [];

  if (this.outputConnection) {
    if (this.isShadow_) {
      shapes.push('argument');
    } else {
      shapes.push('reporter');
    }
    if (this.edgeShape_ === Blockly.OUTPUT_SHAPE_HEXAGONAL) {
      shapes.push('boolean');
    } else if (this.edgeShape_ === Blockly.OUTPUT_SHAPE_ROUND) {
      shapes.push('round');
    } else if (this.edgeShape_ === Blockly.OUTPUT_SHAPE_SQUARE) {
      shapes.push('square');
    } else if (this.edgeShape_ === Blockly.OUTPUT_SHAPE_OBJECT) {
      shapes.push('object');
    } else if (this.edgeShape_ === Blockly.OUTPUT_SHAPE_VECTOR) {
      shapes.push('vector');
    } else if (Blockly.CustomShapes.has(this.edgeShape_)) {
      shapes.push(Blockly.CustomShapes.get(this.edgeShape_).name);
    }
  } else {
    // count the number of statement inputs
    var inputList = this.inputList;
    var statementCount = 0;
    for (var i = 0, input; input = inputList[i]; i++) {
      if (input.connection && input.connection.type === Blockly.NEXT_STATEMENT) {
        statementCount++;
      }
    }

    if (statementCount) {
      shapes.push('c-block');
      shapes.push('c-' + statementCount);
    }
    if (this.startHat_) {
      shapes.push('hat'); // c-block+hats are possible (e.x. reprter procedures)
    } else if (!statementCount) {
      shapes.push('stack'); //only call it "stack" if it's not a c-block
    }
    if (!this.nextConnection) {
      shapes.push('end');
    }
  }

  this.svgGroup_.setAttribute('data-shapes', shapes.join(' '));

  if (this.getCategory()) {
    this.svgGroup_.setAttribute('data-category', this.getCategory());
  }
};

/**
 * Render the top edge of the block.
 * @param {!Array.<string>} steps Path of block outline.
 * @param {number} rightEdge Minimum width of block.
 * @private
 */
Blockly.BlockSvg.prototype.renderDrawTop_ = function(steps, rightEdge) {
  if (this.type == Blockly.PROCEDURES_DEFINITION_BLOCK_TYPE) {
    steps.push('m 0, 0');
    steps.push(Blockly.BlockSvg.TOP_LEFT_CORNER_DEFINE_HAT);
  } else {
    // Position the cursor at the top-left starting point.
    if (this.squareTopLeftCorner_ || this.joinTopCornersWithStack_) {
      steps.push('m 0,0');
      if (this.startHat_) {
        steps.push(Blockly.BlockSvg.START_HAT_PATH);
      }
      // Skip space for the output shape
      if (this.edgeShapeWidth_) {
        steps.push('m ' + this.edgeShapeWidth_ + ',0');
      }
    } else {
      steps.push(this.makeTopLeftCornerStart());
      // Top-left rounded corner.
      steps.push(this.makeTopLeftCorner());
    }

    // Top edge.
    if (this.previousConnection) {
      var notchStart = Blockly.BlockSvg.NOTCH_START_PADDING;

      // Create previous block connection.
      var connectionX = (this.RTL ?
          -Blockly.BlockSvg.NOTCH_WIDTH : Blockly.BlockSvg.NOTCH_WIDTH);

      // Reporters have a bit more baggage to deal with.
      // We need to shift the notch and its stack to fit next to its edge shape.
      if (this.edgeShape_) {
        notchStart = (
          Blockly.BlockSvg.NOTCH_START_PADDING +
          this.edgeShapeWidth_ -
          Blockly.BlockSvg.CORNER_RADIUS
        );
        connectionX += this.RTL ? -(this.edgeShapeWidth_ - Blockly.BlockSvg.CORNER_RADIUS) :
          (this.edgeShapeWidth_ - Blockly.BlockSvg.CORNER_RADIUS);
      };

      // Only do this if notch drops an apple
      if (!this.startHat_) {
        // Space before the notch
        var notchStartX = notchStart;
        steps.push('H', notchStartX);
        steps.push(Blockly.BlockSvg.NOTCH_PATH_LEFT);
      };

      this.previousConnection.setOffsetInBlock(connectionX, 0);
    }
  }
  this.width = rightEdge;
};

/**
 * Render the right edge of the block.
 * @param {!Array.<string>} steps Path of block outline.
 * @param {!Array.<!Array.<!Object>>} inputRows 2D array of objects, each
 *     containing position information.
 * @param {number} iconWidth Offset of first row due to icons.
 * @param {?Blockly.BlockSvg} above Stack neighbor joined at the top edge.
 * @param {?Blockly.BlockSvg} below Stack neighbor joined at the bottom edge.
 * @return {number} Height of block.
 * @private
 */
Blockly.BlockSvg.prototype.renderDrawRight_ = function(steps,
    inputRows, iconWidth, above, below) {
  var cursorX = 0;
  var cursorY = 0;
  var connectionX, connectionY;
  this.stackTopEdge_ = undefined;
  this.stackBottomEdge_ = inputRows.rightEdge;
  this.flattenTopRightCornerWithStack_ = false;
  this.flattenBottomRightCornerWithStack_ = false;
  for (var y = 0, row; row = inputRows[y]; y++) {
    cursorX = row.paddingStart;
    if (y == 0) {
      cursorX += this.RTL ? -iconWidth : iconWidth;
    }

    if (row.type == Blockly.BlockSvg.INLINE) {
      // Inline inputs.
      for (var x = 0, input; input = row[x]; x++) {
        // Align fields vertically within the row.
        // Moves the field to half of the row's height.
        // In renderFields_, the field is further centered
        // by its own rendered height.
        var fieldY = cursorY + row.height / 2;

        var fieldX = Blockly.BlockSvg.getAlignedCursor_.call(this, cursorX, input,
            inputRows.rightEdge, inputRows, x);

        cursorX = this.renderFields_(input.fieldRow, fieldX, fieldY);
        if (input.type == Blockly.INPUT_VALUE) {
          // Create inline input connection.
          // In blocks with a notch, inputs should be bumped to a min X,
          // to avoid overlapping with the notch.
          if (this.previousConnection) {
            cursorX = Math.max(cursorX, Blockly.BlockSvg.INPUT_AND_FIELD_MIN_X);
          }
          connectionX = this.RTL ? -cursorX : cursorX;
          // Attempt to center the connection vertically.
          var connectionYOffset = row.height / 2;
          connectionY = cursorY + connectionYOffset;
          input.connection.setOffsetInBlock(connectionX, connectionY);
          this.renderInputShape_(input, cursorX, cursorY + connectionYOffset);
          cursorX += input.renderWidth + Blockly.BlockSvg.SEP_SPACE_X;
        }
      }
      // Remove final separator and replace it with right-padding.
      cursorX -= Blockly.BlockSvg.SEP_SPACE_X;
      // cursorX -= inputRows.hasStatement ? (inputRows.statementEdge / 2) : 0;
      cursorX += row.paddingEnd;
      // Update right edge for all inputs, such that all rows
      // stretch to be at least the size of all previous rows.
      inputRows.rightEdge = Math.max(cursorX, inputRows.rightEdge);
      // Move to the right edge
      cursorX = Math.max(cursorX, inputRows.rightEdge);
        this.width = Math.max(this.width, cursorX);
        var hasRoundedRight = !this.edgeShape_ ||
          (this.edgeShape_ && (this.hasStatementInput || this.hasStackConnection));
      var previousRow = y > 0 ? inputRows[y - 1] : null;
      var nextRow = y < inputRows.length - 1 ? inputRows[y + 1] : null;
      var startsAfterStatement = previousRow && previousRow.type == Blockly.NEXT_STATEMENT;
      var endsBeforeStatement = nextRow && nextRow.type == Blockly.NEXT_STATEMENT;
        var needsTopCorner = y == 0 || startsAfterStatement;
        var needsBottomCorner = y == inputRows.length - 1 || endsBeforeStatement;

      // cursorX includes the fields and connected inputs measured this pass.
      // this.width at the start of renderDraw_ still describes the last pass.
      if (y == 0) {
        this.stackTopEdge_ = cursorX;
        this.flattenTopRightCornerWithStack_ = !!above &&
            Blockly.BlockSvg.shouldFlattenStackEdge_(cursorX, above.stackBottomEdge_);
        needsTopCorner = !this.flattenTopRightCornerWithStack_;
      }
      if (y == inputRows.length - 1) {
        this.stackBottomEdge_ = cursorX;
        this.flattenBottomRightCornerWithStack_ = !!below &&
            Blockly.BlockSvg.shouldFlattenStackEdge_(cursorX, below.stackTopEdge_);
        needsBottomCorner = !this.flattenBottomRightCornerWithStack_;
      }

      if (!this.edgeShape_) {
        if (hasRoundedRight && needsTopCorner) {
          // Draw a top-right corner at the start of each rounded vertical segment.
          steps.push('H', cursorX - Blockly.BlockSvg.CORNER_RADIUS - this.edgeShapeWidth_);
          steps.push(this.makeTopRightCorner());
        } else {
          steps.push('H', cursorX - this.edgeShapeWidth_);
        }
      } else if (this.hasStatementInput || this.hasStackConnection) {
        if (needsTopCorner) {
          // Draw a top-right corner at the start of each rounded vertical segment.
          steps.push('H', cursorX - Blockly.BlockSvg.CORNER_RADIUS);
          steps.push(this.makeTopRightCorner());
        } else {
          steps.push('H', cursorX);
        }
      } else {
        // Don't include corner radius - no corner (edge shape drawn).
        if (this.edgeShape_ === Blockly.OUTPUT_SHAPE_VECTOR) {
          steps.push('H', cursorX - Blockly.BlockSvg.CORNER_RADIUS);
        } else {
          steps.push('H', cursorX - this.edgeShapeWidth_);
        }
      }

      if (hasRoundedRight) {
        // Consume corner height at row boundaries where corners are actually drawn.
        var verticalStep = row.height;
        if (needsTopCorner) verticalStep -= Blockly.BlockSvg.CORNER_RADIUS;
        if (needsBottomCorner) verticalStep -= Blockly.BlockSvg.CORNER_RADIUS;
        if (verticalStep > 0) {
          steps.push('v', verticalStep);
        }
      }
    } else if (row.type == Blockly.NEXT_STATEMENT) {
      // Nested statement.
      var input = row[0];
      var fieldX = cursorX;
      // Align fields vertically within the row.
      // In renderFields_, the field is further centered by its own height.
      var offsetCursorY_ = 0;
      var fieldY = cursorY;
      fieldY += Blockly.BlockSvg.MIN_STATEMENT_INPUT_HEIGHT;

      var targetBlock = input.connection && input.connection.targetBlock();
      if (
        this.type === Blockly.PROCEDURES_DEFINITION_BLOCK_TYPE &&
        targetBlock && (
          targetBlock.type === Blockly.PROCEDURES_PROTOTYPE_BLOCK_TYPE &&
          targetBlock.startHat_
        )
      ) {
        offsetCursorY_ += Blockly.BlockSvg.START_HAT_HEIGHT / 2;
      }

      this.renderFields_(input.fieldRow, fieldX, fieldY + offsetCursorY_);
      // Move to the start of the notch.
      cursorX = inputRows.statementEdge + Blockly.BlockSvg.NOTCH_WIDTH;

      if (this.type == Blockly.PROCEDURES_DEFINITION_BLOCK_TYPE) {
        this.stackBottomEdge_ = this.renderDefineBlock_(steps, inputRows, input, row, cursorY);
      } else {
        this.stackBottomEdge_ = inputRows.rightEdge;
        Blockly.BlockSvg.drawStatementInputFromTopRight_.call(this, steps, cursorX,
            inputRows.rightEdge, row);
      }
      // Create statement connection.
      connectionX = this.RTL ? -cursorX : cursorX;
      input.connection.setOffsetInBlock(connectionX, cursorY + offsetCursorY_);
      if (input.connection.isConnected()) {
        this.width = Math.max(this.width, inputRows.statementEdge +
          input.connection.targetBlock().getHeightWidth().width);
      }
      if (this.type != Blockly.PROCEDURES_DEFINITION_BLOCK_TYPE &&
        (y == inputRows.length - 1 ||
          inputRows[y + 1].type == Blockly.NEXT_STATEMENT)) {
        // If the final input is a statement stack, add a small row underneath.
        // Consecutive statement stacks are also separated by a small divider.
        steps.push(this.makeTopRightCorner());
        steps.push('v', Blockly.BlockSvg.EXTRA_STATEMENT_ROW_Y - 2 * Blockly.BlockSvg.CORNER_RADIUS); // marker
        cursorY += Blockly.BlockSvg.EXTRA_STATEMENT_ROW_Y;
      }
      if (y == inputRows.length - 1 && below &&
          Blockly.BlockSvg.shouldFlattenStackEdge_(this.stackBottomEdge_, below.stackTopEdge_)) {
        this.flattenBottomRightCornerWithStack_ = true;
        // Replace the vertical distance normally covered by the bottom arc.
        steps.push('v', Blockly.BlockSvg.CORNER_RADIUS);
      }
    }
    cursorY += row.height;
  }
  this.drawEdgeShapeRight_(steps);
  if (!inputRows.length) {
    cursorY = Blockly.BlockSvg.MIN_BLOCK_Y;
    steps.push('V', cursorY);
  }
  return cursorY;
};

/**
 * Render the input shapes.
 * If there's a connected block, hide the input shape.
 * Otherwise, draw and set the position of the input shape.
 * @param {!Blockly.Input} input Input to be rendered.
 * @param {Number} x X offset of input.
 * @param {Number} y Y offset of input.
 */
Blockly.BlockSvg.prototype.renderInputShape_ = function(input, x, y) {
  var inputShape = input.outlinePath;
  if (!inputShape) {
    // No input shape for this input - e.g., the block is an insertion marker.
    return;
  }
  // Input shapes are only visibly rendered on non-connected slots.
  if (input.connection.targetConnection) {
    inputShape.setAttribute('style', 'visibility: hidden');

    if (inputShape.booleanCheckbox) {
      inputShape.booleanCheckbox.setAttribute('style', 'visibility: hidden');
    }
  } else {
    var inputShapeX = 0, inputShapeY = 0;
    var inputShapeInfo =
        Blockly.BlockSvg.getInputShapeInfo_(input.connection.getOutputShape());
    if (this.RTL) {
      inputShapeX = -x - inputShapeInfo.width;
    } else {
      inputShapeX = x;
    }
    inputShapeY = y - (Blockly.BlockSvg.INPUT_SHAPE_HEIGHT / 2);
    inputShape.setAttribute('d', inputShapeInfo.path);
    inputShape.setAttribute('transform',
        'translate(' + inputShapeX + ',' + inputShapeY + ')');
    inputShape.setAttribute('data-argument-type', inputShapeInfo.argType);
    inputShape.setAttribute('style', 'visibility: visible');
    if (inputShapeInfo.argType == 'boolean') {
      // Allow a custom cursor for the field to use as a "quick callback".
      if (!input.booleanCheckbox) {
        input.booleanCheckbox = Blockly.utils.createSvgElement('path', {
          'class': 'blocklyText blocklyBooleanCheckbox',
          'opacity': '0.5',
          'd': Blockly.FieldCheckbox.CROSS
        });
        inputShape.after(input.booleanCheckbox);
      }

      input.booleanCheckbox.setAttribute(
          'transform', 'translate(' + (
            inputShapeX + 24
          ) + ',' + (
            inputShapeY + 16
          ) + ') scale(1.5)'
      );

      input.booleanCheckbox.setAttribute('style', 'visibility: visible');
      inputShape.style.cursor = Blockly.FieldCheckbox.prototype.CURSOR;
    }
  }
};

/**
 * Render the bottom edge of the block.
 * @param {!Array.<string>} steps Path of block outline.
 * @param {number} cursorY Height of block.
 * @private
 */
Blockly.BlockSvg.prototype.renderDrawBottom_ = function(steps, cursorY) {
  this.height = cursorY + this.cursorYoffset_;
  if ((!this.edgeShape_ || this.hasStatementInput || this.hasStackConnection) &&
      !this.flattenBottomRightCornerWithStack_) {
    steps.push(this.makeBottomRightCorner());
  }
  if (this.nextConnection) {
    // Move to the right-side of the notch.
    var notchStart = (
      Blockly.BlockSvg.NOTCH_WIDTH +
      Blockly.BlockSvg.NOTCH_START_PADDING +
      Blockly.BlockSvg.CORNER_RADIUS
    );

    // Create next block connection.
    var connectionX = this.RTL ? -Blockly.BlockSvg.NOTCH_WIDTH :
        Blockly.BlockSvg.NOTCH_WIDTH;

    // Reporters have a bit more baggage to deal with.
    // We need to shift the notch and its stack to fit next to its edge shape.
    if (this.edgeShape_) {
      notchStart = (
        Blockly.BlockSvg.NOTCH_WIDTH +
        Blockly.BlockSvg.NOTCH_START_PADDING +
        this.edgeShapeWidth_
      );
      connectionX += this.RTL ? -(this.edgeShapeWidth_ - Blockly.BlockSvg.CORNER_RADIUS) :
        (this.edgeShapeWidth_ - Blockly.BlockSvg.CORNER_RADIUS);
    };

    var notchStartX = notchStart;

    steps.push('H', notchStartX, ' ');
    steps.push(Blockly.BlockSvg.NOTCH_PATH_RIGHT);

    this.nextConnection.setOffsetInBlock(connectionX, cursorY);
    // Include height of notch in block height.
    this.height += Blockly.BlockSvg.NOTCH_HEIGHT;
  }
  // Bottom horizontal line
  if (!this.edgeShape_) {
    if (this.joinBottomCornersWithStack_) {
      steps.push('H', 0);
    } else {
      steps.push('H', Blockly.BlockSvg.CORNER_RADIUS);
      // Bottom left corner
      steps.push(this.makeBottomLeftCorner());
    }
  } else {
    if (this.edgeShape_ === Blockly.OUTPUT_SHAPE_VECTOR) {
      steps.push('H', Blockly.BlockSvg.CORNER_RADIUS);
    } else {
      steps.push('H', this.edgeShapeWidth_);
    }
  }
};

/**
 * Render the left edge of the block.
 * @param {!Array.<string>} steps Path of block outline.
 * @param {number} cursorY Height of block.
 * @private
 */
Blockly.BlockSvg.prototype.renderDrawLeft_ = function(steps) {
  if (this.outputConnection) {
    // Scratch-style reporters have output connection y at half block height.
    this.outputConnection.setOffsetInBlock(0, this.height / 2);
  }
  if (this.edgeShape_) {
    // Draw the left-side edge shape.
    if (this.edgeShape_ === Blockly.OUTPUT_SHAPE_ROUND) {
      // Draw a rounded arc.
      steps.push(
        'a ' + 
          this.edgeShapeWidth_ + ' ' +
          this.edgeShapeWidth_ +
          ' 0 0 1 ' + 
          -this.edgeShapeWidth_ + ' ' +
          -this.edgeShapeWidth_ +
        'v ' + 
          -(this.edgeShapeHeight_ - this.edgeShapeWidth_) * 2 +
        'a ' + 
          this.edgeShapeWidth_ + ' ' +
          this.edgeShapeWidth_ +
          ' 0 0 1 ' + 
          this.edgeShapeWidth_ + ' ' +
          -this.edgeShapeWidth_
        );
    } else if (this.edgeShape_ === Blockly.OUTPUT_SHAPE_HEXAGONAL) {
      // Draw a half-hexagon.
      steps.push(
        'l ' + 
          -this.edgeShapeWidth_ + ' ' + 
          -this.edgeShapeHeight_ +
        ' l ' + 
          this.edgeShapeWidth_ + ' ' + 
          -this.edgeShapeHeight_
      );
    } else if (this.edgeShape_ === Blockly.OUTPUT_SHAPE_OBJECT) {
      // Draw a half-lemon.
      steps.push(
        'c ' + 
          (this.edgeShapeWidth_ * -0.4375) + 
          ' 0 ' + 
          (this.edgeShapeWidth_ * -0.4375) + ' ' + 
          (this.edgeShapeHeight_ * -0.875) + ' ' + // width
          (this.edgeShapeWidth_ * -0.875) + ' ' +
          (this.edgeShapeHeight_ * -0.875) + // width
        ' c ' + 
          (this.edgeShapeWidth_ * -0.0625) + 
          ' 0 ' + 
          (this.edgeShapeWidth_ * -0.125) + ' ' + 
          (this.edgeShapeHeight_ * -0.0625) + ' ' +
          (this.edgeShapeWidth_ * -0.125) + ' ' + 
          (this.edgeShapeHeight_ * -0.125) + // width
        ' c ' + 
          ' 0 ' + 
          (this.edgeShapeHeight_ * -0.0625) + ' ' + // width
          (this.edgeShapeWidth_ * 0.0625) + ' ' + 
          (this.edgeShapeHeight_ * -0.125) + ' ' + // width
          (this.edgeShapeWidth_ * 0.125) + ' ' + 
          (this.edgeShapeHeight_ * -0.125) + // width
        ' c ' + 
          (this.edgeShapeWidth_ * 0.4375) + 
          ' 0 ' + 
          (this.edgeShapeWidth_ * 0.4375) + ' ' + 
          (this.edgeShapeHeight_ * -0.875) + ' ' + // width
          (this.edgeShapeWidth_ * 0.875) + ' ' + 
          (this.edgeShapeHeight_ * -0.875));// width
    } else if (this.edgeShape_ === Blockly.OUTPUT_SHAPE_VECTOR) {
      // Hybrid side: square at the bottom, rounded at the top.
      var smallRadius = Math.max(1, Math.min(
          Blockly.BlockSvg.CORNER_RADIUS,
          this.edgeShapeWidth_,
          this.edgeShapeHeight_
      ));
      var largeArcDx = this.edgeShapeWidth_;
      steps.push(
        ' a ' +
          smallRadius + ' ' + smallRadius +
          ' 0 0 1 ' +
          (-smallRadius) + ' ' + (-smallRadius) +
        ' v ' +
          -(this.edgeShapeHeight_ - smallRadius) +
        ' a ' +
          this.edgeShapeWidth_ + ' ' + this.edgeShapeHeight_ +
          ' 0 0 1 ' +
          largeArcDx + ' ' + (-this.edgeShapeHeight_)
      );
    } else if (Blockly.CustomShapes.has(this.edgeShape_)) {
      steps = Blockly.CustomShapes.get(this.edgeShape_).paths.left(this, steps);
    }
  }
  steps.push('z');
};

/**
 * Draw the edge shape (rounded or hexagonal) on the right side of a block with
 * an output.
 * @param {!Array.<string>} steps Path of block outline.
 * @private
 */
Blockly.BlockSvg.prototype.drawEdgeShapeRight_ = function(steps) {
  if (this.edgeShape_ && !this.hasStatementInput && !this.hasStackConnection) {
    // Draw the right-side edge shape.
    if (this.edgeShape_ === Blockly.OUTPUT_SHAPE_ROUND) {
      // Draw a rounded arc.
      steps.push(
        'a ' + 
          -this.edgeShapeWidth_ + ' ' +
          -this.edgeShapeWidth_ +
          ' 0 0 1 ' + 
          this.edgeShapeWidth_ + ' ' +
          this.edgeShapeWidth_ +
        'v ' + 
          (this.edgeShapeHeight_ - this.edgeShapeWidth_) * 2 +
        'a ' + 
          -this.edgeShapeWidth_ + ' ' +
          -this.edgeShapeWidth_ +
          ' 0 0 1 ' + 
          -this.edgeShapeWidth_ + ' ' +
          this.edgeShapeWidth_
        );
    } else if (this.edgeShape_ === Blockly.OUTPUT_SHAPE_HEXAGONAL) {
      // Draw an half-hexagon.
      steps.push(
        'l ' + 
          this.edgeShapeWidth_ + ' ' + 
          this.edgeShapeHeight_ +
        ' l ' + 
          -this.edgeShapeWidth_ + ' ' + 
          this.edgeShapeHeight_
        );
    } else if (this.edgeShape_ === Blockly.OUTPUT_SHAPE_OBJECT) {
      // Draw an half-lemon.
      steps.push(
        'c ' + 
          (this.edgeShapeWidth_ * 0.4375) + 
          ' 0 ' + 
          (this.edgeShapeWidth_ * 0.4375) + ' ' + 
          (this.edgeShapeHeight_ * 0.875) + ' ' + // width
          (this.edgeShapeWidth_ * 0.875) + ' ' +
          (this.edgeShapeHeight_ * 0.875) + // width
        ' c ' + 
          (this.edgeShapeWidth_ * 0.0625) + 
          ' 0 ' + 
          (this.edgeShapeWidth_ * 0.125) + ' ' + 
          (this.edgeShapeHeight_ * 0.0625) + ' ' +
          (this.edgeShapeWidth_ * 0.125) + ' ' + 
          (this.edgeShapeHeight_ * 0.125) + // width
        ' c ' + 
          ' 0 ' + 
          (this.edgeShapeHeight_ * 0.0625) + ' ' + // width
          (this.edgeShapeWidth_ * -0.0625) + ' ' + 
          (this.edgeShapeHeight_ * 0.125) + ' ' + // width
          (this.edgeShapeWidth_ * -0.125) + ' ' + 
          (this.edgeShapeHeight_ * 0.125) + // width
        ' c ' + 
          (this.edgeShapeWidth_ * -0.4375) + 
          ' 0 ' + 
          (this.edgeShapeWidth_ * -0.4375) + ' ' + 
          (this.edgeShapeHeight_ * 0.875) + ' ' + // width
          (this.edgeShapeWidth_ * -0.875) + ' ' + 
          (this.edgeShapeHeight_ * 0.875));// width
    } else if (this.edgeShape_ === Blockly.OUTPUT_SHAPE_VECTOR) {
      // Hybrid side: square at the top, rounded at the bottom.
      var smallRadius = Math.max(1, Math.min(
          Blockly.BlockSvg.CORNER_RADIUS,
          this.edgeShapeWidth_,
          this.edgeShapeHeight_
      ));
      var largeArcDx = this.edgeShapeWidth_;
      steps.push(
        ' a ' +
          smallRadius + ' ' + smallRadius +
          ' 0 0 1 ' +
          smallRadius + ' ' + smallRadius +
        ' v ' +
          (this.edgeShapeHeight_ - smallRadius) +
        ' a ' +
          this.edgeShapeWidth_ + ' ' + this.edgeShapeHeight_ +
          ' 0 0 1 ' +
          (-largeArcDx) + ' ' + this.edgeShapeHeight_
      );
    } else if (Blockly.CustomShapes.has(this.edgeShape_)) {
      steps = Blockly.CustomShapes.get(this.edgeShape_).paths.right(this, steps);
    }
  }
};

/**
 * Position an new block correctly, so that it doesn't move the existing block
 * when connected to it.
 * @param {!Blockly.Block} newBlock The block to position - either the first
 *     block in a dragged stack or an insertion marker.
 * @param {!Blockly.Connection} newConnection The connection on the new block's
 *     stack - either a connection on newBlock, or the last NEXT_STATEMENT
 *     connection on the stack if the stack's being dropped before another
 *     block.
 * @param {!Blockly.Connection} existingConnection The connection on the
 *     existing block, which newBlock should line up with.
 */
Blockly.BlockSvg.prototype.positionNewBlock = function(newBlock, newConnection,
    existingConnection) {
  // We only need to position the new block if it's before the existing one,
  // otherwise its position is set by the previous block.
  if (newConnection.type == Blockly.NEXT_STATEMENT) {
    var dx = existingConnection.x_ - newConnection.x_;
    var dy = existingConnection.y_ - newConnection.y_;

    newBlock.moveBy(dx, dy);
  }
};

/**
 * Draw the outline of a statement input, starting at the top right corner.
 * @param {!Array.<string>} steps Path of block outline.
 * @param {number} cursorX The x position of the start of the notch at the top
 *     of the input.
 * @param {number} rightEdge The far right edge of the block, which determines
 *     how wide the statement input is.
 * @param {!Array.<!Object>} row An object containing information about the
 *     current row, including its height and whether it should have a notch at
 *     the bottom.
 * @private
 */
Blockly.BlockSvg.drawStatementInputFromTopRight_ = function(steps, cursorX,
    rightEdge, row) {
  Blockly.BlockSvg.drawStatementInputTop_.call(this, steps, cursorX);
  steps.push('v', row.height - Blockly.BlockSvg.CORNER_RADIUS * 2);
  Blockly.BlockSvg.drawStatementInputBottom_.call(this, steps, rightEdge, row);
};

/**
 * Draw the top of the outline of a statement input, starting at the top right
 * corner.
 * @param {!Array.<string>} steps Path of block outline.
 * @param {number} cursorX The x position of the start of the notch at the top
 *     of the input.
 * @private
 */
Blockly.BlockSvg.drawStatementInputTop_ = function(steps, cursorX) {
  steps.push(this.makeBottomRightCorner());
  steps.push('H', cursorX + Blockly.BlockSvg.STATEMENT_INPUT_INNER_SPACE +
    (2 * Blockly.BlockSvg.CORNER_RADIUS - (Blockly.BlockSvg.CORNER_RADIUS - 4))); // marker
  steps.push(Blockly.BlockSvg.NOTCH_PATH_RIGHT);
  steps.push('h', '-' + Blockly.BlockSvg.STATEMENT_INPUT_INNER_SPACE);
  steps.push(this.makeInnerTopLeftCorner()); // Inner top left corner
};

/**
 * Draw the bottom of the outline of a statement input, starting at the inner
 * left corner.
 * @param {!Array.<string>} steps Path of block outline.
 * @param {number} rightEdge The far right edge of the block, which determines
 *     how wide the statement input is.
 * @param {!Array.<!Object>} row An object containing information about the
 *     current row, including its height and whether it should have a notch at
 *     the bottom.
 * @private
 */
Blockly.BlockSvg.drawStatementInputBottom_ = function(steps, rightEdge, row) {
  steps.push(this.makeInnerBottomLeftCorner()); // Inner bottom left corner
  if (row.statementNotchAtBottom) {
    steps.push('h ', Blockly.BlockSvg.STATEMENT_INPUT_INNER_SPACE);
    steps.push(Blockly.BlockSvg.NOTCH_PATH_LEFT);
  }
  steps.push('H', rightEdge - Blockly.BlockSvg.CORNER_RADIUS);
};

/**
 * Render part of the hat and the right side of the define block to fully wrap
 * the connected statement block.
 * Scratch-specific.
 * @param {!Array.<string>} steps Path of block outline.
 * @param {!Array.<!Array.<!Object>>} inputRows 2D array of objects, each
 *     containing position information.
 * @param {!Blockly.Input} input The input that is currently being rendered.
 * @param {!Array.<!Object>} row An object containing information about the
 *     current row, including its height and whether it should have a notch at
 *     the bottom.
 * @param {number} cursorY The y position of the start of this row.  Used to
 *     position the following dummy input's fields.
 * @return {number} Right edge of the outline, including the prototype padding.
 * @private
 */
Blockly.BlockSvg.prototype.renderDefineBlock_ = function(steps, inputRows,
    input, row, cursorY) {
  // Following text shows up as a dummy input after the statement input, which
  // we are forcing to stay inline with the statement input instead of letting
  // it drop to a new line.
  var hasFollowingText = row.length == 2;

  // Figure out where the right side of the block is.
  var rightSide = inputRows.rightEdge;
  var targetBlock = input.connection && input.connection.targetBlock();
  if (targetBlock) {
    rightSide = inputRows.statementEdge +
        targetBlock.getHeightWidth().width +
        Blockly.BlockSvg.DEFINE_BLOCK_PADDING_RIGHT;
  } else {
    // Handles the case where block is being rendered as an insertion marker
    rightSide = Math.max(Blockly.BlockSvg.MIN_BLOCK_X_WITH_STATEMENT, rightSide)
    + Blockly.BlockSvg.DEFINE_BLOCK_PADDING_RIGHT;
  }
  rightSide -= Blockly.BlockSvg.DEFINE_HAT_CORNER_RADIUS;

  if (hasFollowingText) {
    var followingTextInput = row[1];
    var fieldStart = rightSide + 3 * Blockly.BlockSvg.SEP_SPACE_X;
    rightSide += followingTextInput.fieldRow[0].getSize().width;
    rightSide += 2 * Blockly.BlockSvg.SEP_SPACE_X;

    // Align fields vertically within the row.
    // In renderFields_, the field is further centered by its own height.
    // The dummy input's fields did not get laid out normally because we're
    // forcing them to stay inline with a statement input.
    var fieldY = cursorY;
    fieldY += Blockly.BlockSvg.MIN_STATEMENT_INPUT_HEIGHT;
    this.renderFields_(followingTextInput.fieldRow, fieldStart, fieldY);
  }
  // Draw the top and the right corner of the hat.
  steps.push('H', rightSide);
  steps.push(Blockly.BlockSvg.TOP_RIGHT_CORNER_DEFINE_HAT);
  row.height += 3 * Blockly.BlockSvg.GRID_UNIT;
  // Draw the right side of the block around the statement input.
  steps.push('v', row.height);
  // row.height will be used to update the cursor in the calling function.
  row.height += Blockly.BlockSvg.GRID_UNIT;
  return rightSide + Blockly.BlockSvg.DEFINE_HAT_CORNER_RADIUS;
};

/**
 * Get some information about the input shape to draw, based on the type of the
 * connection.
 * @param {number} shape An enum representing the shape of the connection we're
 *     drawing around.
 * @return {!Object} An object containing an SVG path, a string representation
 *     of the argument type, and a width.
 * @private
 */
Blockly.BlockSvg.getInputShapeInfo_ = function(shape) {
  var inputShapePath = null;
  var inputShapeArgType = null;
  var inputShapeWidth = 0;

  switch (shape) {
  case Blockly.OUTPUT_SHAPE_VECTOR:
      var cornerRadius = Blockly.BlockSvg.CORNER_RADIUS;
      inputShapePath =
        'M ' + (4 * Blockly.BlockSvg.GRID_UNIT) + ',0' +
        ' H ' + (12 * Blockly.BlockSvg.GRID_UNIT - cornerRadius) +
        ' a ' + cornerRadius + ' ' + cornerRadius +
          ' 0 0 1 ' + cornerRadius + ' ' + cornerRadius +
        ' V ' + (4 * Blockly.BlockSvg.GRID_UNIT) +
        ' A ' + (4 * Blockly.BlockSvg.GRID_UNIT) + ' ' +
          (4 * Blockly.BlockSvg.GRID_UNIT) +
          ' 0 0 1 ' +
          (8 * Blockly.BlockSvg.GRID_UNIT) + ' ' +
          (8 * Blockly.BlockSvg.GRID_UNIT) +
        ' H ' + cornerRadius +
        ' a ' + cornerRadius + ' ' + cornerRadius +
          ' 0 0 1 ' + (-cornerRadius) + ' ' + (-cornerRadius) +
        ' V ' + (4 * Blockly.BlockSvg.GRID_UNIT) +
        ' A ' + (4 * Blockly.BlockSvg.GRID_UNIT) + ' ' +
          (4 * Blockly.BlockSvg.GRID_UNIT) +
          ' 0 0 1 ' +
          (4 * Blockly.BlockSvg.GRID_UNIT) + ' 0' +
        ' z';
    inputShapeWidth = Blockly.BlockSvg.INPUT_SHAPE_SQUARE_WIDTH;
    inputShapeArgType = 'vector';
    break;
    case Blockly.OUTPUT_SHAPE_HEXAGONAL:
      inputShapePath = Blockly.BlockSvg.INPUT_SHAPE_HEXAGONAL;
      inputShapeWidth = Blockly.BlockSvg.INPUT_SHAPE_HEXAGONAL_WIDTH;
      inputShapeArgType = 'boolean';
      break;
    case Blockly.OUTPUT_SHAPE_ROUND:
      inputShapePath = Blockly.BlockSvg.INPUT_SHAPE_ROUND;
      inputShapeWidth = Blockly.BlockSvg.INPUT_SHAPE_ROUND_WIDTH;
      inputShapeArgType = 'round';
      break;
    case Blockly.OUTPUT_SHAPE_OBJECT:
      inputShapePath = Blockly.BlockSvg.INPUT_SHAPE_OBJECT;
      inputShapeWidth = Blockly.BlockSvg.INPUT_SHAPE_OBJECT_WIDTH;
      inputShapeArgType = 'object';
      break;
    case Blockly.OUTPUT_SHAPE_SQUARE:
    default: {
      if (Blockly.CustomShapes.has(shape)) {
        const shapeInfo = Blockly.CustomShapes.get(shape);
        inputShapePath = shapeInfo.paths.argument;
        inputShapeWidth = shapeInfo.width;
        inputShapeArgType = shapeInfo.name;
        break;
      }
      // If the input connection is not connected, draw a hole shape.
      inputShapePath = Blockly.BlockSvg.INPUT_SHAPE_SQUARE;
      inputShapeWidth = Blockly.BlockSvg.INPUT_SHAPE_SQUARE_WIDTH;
      inputShapeArgType = 'square';
      break;
    }
  }
  return {
    path: inputShapePath,
    argType: inputShapeArgType,
    width: inputShapeWidth
  };
};

/**
 * Get the correct cursor position for the given input, based on alignment,
 * the total size of the block, and the size of the input.
 * @param {number} cursorX The minimum x value of the cursor.
 * @param {!Blockly.Input} input The input to align the fields for.
 * @param {number} rightEdge The maximum width of the block.  Right-aligned
 *     fields are positioned based on this number.
 * @return {number} The new cursor position.
 * @private
 */
Blockly.BlockSvg.getAlignedCursor_ = function(cursorX, input, rightEdge, inputRows, x) {
  // Align inline field rows (left/right/centre).
  if (input.align === Blockly.ALIGN_RIGHT) {
    cursorX += rightEdge - input.fieldWidth -
      (3 * Blockly.BlockSvg.SEP_SPACE_X);
  } else if (input.align === Blockly.ALIGN_CENTRE) {
    cursorX = Math.max(cursorX, rightEdge / 2 - input.fieldWidth / 2);
  }
  if ((this.hasStackConnection || this.hasStatementInput) && x == 0 && this.outputConnection) {
    cursorX += this.edgeShapeWidth_;
  }
  return cursorX;
};

/**
 * Update all of the connections on this block with the new locaitons calculated
 * in renderCompute, and move all of the connected blocks based on the new
 * connection locations.
 * @private
 */
Blockly.BlockSvg.prototype.renderMoveConnections_ = function() {
  var dragSurface = this.workspace && this.workspace.getBlockDragSurface &&
    this.workspace.getBlockDragSurface();
  var dragSurfaceRoot = dragSurface && dragSurface.getCurrentBlock &&
    dragSurface.getCurrentBlock();
  var rootBlock = this.getRootBlock && this.getRootBlock();
  var rootSvg = rootBlock && rootBlock.getSvgRoot && rootBlock.getSvgRoot();
  var isRenderingDraggedStack = !!dragSurfaceRoot && !!rootSvg &&
    dragSurfaceRoot == rootSvg;
  var blockTL = this.getRelativeToSurfaceXY();
  // Don't tighten previous or output connections because they are inferior.
  if (this.previousConnection) {
    this.previousConnection.moveToOffset(blockTL);
  }
  if (this.outputConnection) {
    this.outputConnection.moveToOffset(blockTL);
  }

  for (var i = 0; i < this.inputList.length; i++) {
    var conn = this.inputList[i].connection;
    if (conn) {
      conn.moveToOffset(blockTL);
      if (!isRenderingDraggedStack && conn.isConnected()) {
        conn.tighten_();
      }
    }
  }

  if (this.nextConnection) {
    this.nextConnection.moveToOffset(blockTL);
    if (!isRenderingDraggedStack && this.nextConnection.isConnected()) {
      this.nextConnection.tighten_();
    }
  }
};
