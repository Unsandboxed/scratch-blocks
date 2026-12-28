/**
 * @license
 * Visual Blocks Editor
 *
 * Copyright 2011 Google Inc.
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
 * @fileoverview Toolbox from whence to create blocks.
 * @author fraser@google.com (Neil Fraser)
 */

import goog from '../closure-library/closure/goog/base.js';
import Blockly from './blockly_namespace.js';
import './ui_events.js';
import './flyout_horizontal.js';
import './touch.js';
import './flyout_vertical.js';
import '../closure-library/closure/goog/dom/dom.js';
import '../closure-library/closure/goog/dom/tagname.js';
import '../closure-library/closure/goog/events/events.js';
import '../closure-library/closure/goog/events/browserfeature.js';
import '../closure-library/closure/goog/math/rect.js';
import '../closure-library/closure/goog/style/style.js';
import '../closure-library/closure/goog/string/string.js';

/**
 * Class for a Toolbox.
 * Creates the toolbox's DOM.
 * @param {!Blockly.Workspace} workspace The workspace in which to create new
 *     blocks.
 * @constructor
 */
Blockly.Toolbox = function(workspace) {
  /**
   * @type {!Blockly.Workspace}
   * @private
   */
  this.workspace_ = workspace;

  /**
   * Whether toolbox categories should be represented by icons instead of text.
   * @type {boolean}
   * @private
   */
  this.iconic_ = false;

  /**
   * Is RTL vs LTR.
   * @type {boolean}
   */
  this.RTL = workspace.options.RTL;

  /**
   * Whether the toolbox should be laid out horizontally.
   * @type {boolean}
   * @private
   */
  this.horizontalLayout_ = workspace.options.horizontalLayout;

  /**
   * Position of the toolbox and flyout relative to the workspace.
   * @type {number}
   */
  this.toolboxPosition = workspace.options.toolboxPosition;

  /**
   * Active toolbox visual style variant.
   * @type {string}
   * @private
   */
  this.toolboxStyleVariant_ = '';

  /**
   * Ancestor element with `data-theme-style`.
   * @type {?Element}
   * @private
   */
  this.themeStyleHost_ = null;

  /**
   * Watches `data-theme-style` changes for live variant switching.
   * @type {?MutationObserver}
   * @private
   */
  this.themeStyleObserver_ = null;

  /**
   * Remember flyout scroll offsets per category id so returning to a
   * category restores the user's previous scroll position.
   * @type {!Object<string, number>}
   * @private
   */
  this.categoryScrollOffsets_ = Object.create(null);

  /**
   * Optional host callback (movedCategoryId, beforeCategoryId). A null
   * destination means append. The host owns the order and rebuilds the XML.
   * @type {?(function(string, ?string):void)|undefined}
   * @public
   */
  this.onCategoryReorder = null;
};

/**
 * Toolbox style variants.
 * @enum {string}
 */
Blockly.Toolbox.StyleVariant = {
  MODERN_LIST: 'modern-list'
};

/**
 * Width of the toolbox, which changes only in vertical layout.
 * This is the sum of the width of the flyout (250) and the category menu (60).
 * @type {number}
 */
Blockly.Toolbox.prototype.width = 310;

/**
 * Height of the toolbox, which changes only in horizontal layout.
 * @type {number}
 */
Blockly.Toolbox.prototype.height = 0;

/**
 * Current scroll Y of the toolbox.
 * @type {number}
 * @public hacky fr.
 */
Blockly.Toolbox.prototype.scrollY_ = 0;

/**
 * Is the LMB down?
 * @type {boolean}
 * @protected
 */
Blockly.Toolbox.prototype.lmb_ = false;

/**
 * Last scroll Y when LMB was initially pressed.
 * @type {number}
 * @protected
 */
Blockly.Toolbox.prototype.lmbScrollY_ = 0;

/**
 * Last pointer Y.
 * @type {number}
 * @protected
 */
Blockly.Toolbox.prototype.clientY_ = 0;

Blockly.Toolbox.prototype.selectedItem_ = null;

/**
 * Initializes the toolbox.
 */
Blockly.Toolbox.prototype.init = function() {
  var workspace = this.workspace_;
  var svg = this.workspace_.getParentSvg();

  this.initThemeStyleSync_();
  this.updateThemeStyleVariant_();

  /**
   * HTML container for the Toolbox menu.
   * @type {Element}
   */
    this.HtmlDiv = goog.dom.createDom(
      goog.dom.TagName.DIV, this.getVariantClassName_('blocklyToolboxDiv'));
  this.HtmlDiv.setAttribute('dir', workspace.RTL ? 'RTL' : 'LTR');
  svg.parentNode.insertBefore(this.HtmlDiv, svg);

  // Clicking on toolbox closes popups.
  Blockly.bindEventWithChecks_(this.HtmlDiv, 'mousedown', this,
      function(e) {
        // Cancel any gestures in progress.
        this.workspace_.cancelCurrentGesture();
        if (Blockly.utils.isRightButton(e) || e.target == this.HtmlDiv) {
          // Close flyout.
          Blockly.hideChaff(false);
        } else {
          // Just close popups.
          Blockly.hideChaff(true);
          this.lmb_ = true;
          if (this.getStyleVariant() == Blockly.Toolbox.StyleVariant.MODERN_LIST) {
            this.scrollY_ = this.HtmlDiv.scrollTop;
          }
          this.lmbScrollY_ = this.scrollY_;
          this.clientY_ = e.clientY == null ? this.clientY_ : e.clientY;
        }
        Blockly.Touch.clearTouchIdentifier();  // Don't block future drags.
      }, /*opt_noCaptureIdentifier*/ false, /*opt_noPreventDefault*/ true);

  // Manual scrolling for category list.
  Blockly.bindEventWithChecks_(this.HtmlDiv, 'mouseup', this,
      function(e) {
        if (e.button == 0 && this.lmb_) {
          this.lmb_ = false;
        }
      }, /*opt_noCaptureIdentifier*/ false, /*opt_noPreventDefault*/ true);
  Blockly.bindEventWithChecks_(this.HtmlDiv, 'wheel', this,
      function(e) {
        if (!this.lmb_) {
          if (this.getStyleVariant() == Blockly.Toolbox.StyleVariant.MODERN_LIST) {
            // Scroll the container once, rather than also applying the browser's wheel scroll.
            e.preventDefault();
          }
          this.updateScroll_(e.deltaY || 0);
        }
      }, /*opt_noCaptureIdentifier*/ false, /*opt_noPreventDefault*/ false);

  // Mobile requires us to use pointermove instead of mousemove.
  Blockly.bindEventWithChecks_(this.HtmlDiv, 'pointermove', this,
      function(e) {
        var oy_ = this.clientY_ || 0;
        this.clientY_ = e.clientY || 0;
        var drag = this.categoryMenu_ && this.categoryMenu_.reorder_;
        if (this.lmb_ && !(drag && (!drag.touch || drag.active))) {
          this.updateScroll_(oy_ - this.clientY_);
        }
      }, /*opt_noCaptureIdentifier*/ false, /*opt_noPreventDefault*/ true);

  this.createFlyout_();
  this.categoryMenu_ = new Blockly.Toolbox.CategoryMenu(this, this.HtmlDiv);
  this.populate_(workspace.options.languageTree);
  this.position();
};

/**
 * Scroll fr.
 * @param {number} dy Delta Y.
 * @protected
 */
Blockly.Toolbox.prototype.updateScroll_ = function(dy) {
  if (this.getStyleVariant() == Blockly.Toolbox.StyleVariant.MODERN_LIST) {
    this.HtmlDiv.scrollTop += dy || 0;
    this.scrollY_ = this.HtmlDiv.scrollTop;
    return;
  }
  if ((+(dy) || 0) != 0) {
    this.scrollY_ = this.scrollY_ + ((+dy) || 0);
  }
  // Even if the scrollY did not change we should still update this.
  if (this.categoryMenu_) {
    this.categoryMenu_.table.style.transform = this.categoryMenu_.getTranslate(this.scrollY_);
  }
};

/**
 * Dispose of this toolbox.
 */
Blockly.Toolbox.prototype.dispose = function() {
  if (this.themeStyleObserver_) {
    this.themeStyleObserver_.disconnect();
    this.themeStyleObserver_ = null;
  }
  if (this.deleteOverlay_) {
    goog.dom.removeNode(this.deleteOverlay_);
    this.deleteOverlay_ = null;
  }
  this.flyout_.dispose();
  this.categoryMenu_.dispose();
  this.categoryMenu_ = null;
  this.onCategoryReorder = null;
  goog.dom.removeNode(this.HtmlDiv);
  this.workspace_ = null;
  this.lastCategory_ = null;
};

/**
 * Create and configure a flyout based on the main workspace's options.
 * @private
 */
Blockly.Toolbox.prototype.createFlyout_ = function() {
  var workspace = this.workspace_;
  var flags = Blockly.FeatureFlags || {};

  var options = {
    disabledPatternId: workspace.options.disabledPatternId,
    parentWorkspace: workspace,
    RTL: workspace.RTL,
    oneBasedIndex: workspace.options.oneBasedIndex,
    horizontalLayout: workspace.horizontalLayout,
    toolboxPosition: workspace.options.toolboxPosition,
    stackGlowFilterId: workspace.options.stackGlowFilterId,
    pathToMedia: workspace.options.pathToMedia
  };

  if (workspace.horizontalLayout) {
    this.flyout_ = new Blockly.HorizontalFlyout(options);
  } else {
    this.flyout_ = new Blockly.VerticalFlyout(options);
  }
  this.width = this.flyout_.getWidth() + this.getCategoryMenuWidth();
  this.flyout_.setParentToolbox(this);

  var flyoutSvg = this.flyout_.createDom('svg');
  if (flyoutSvg) {
    flyoutSvg.setAttribute('class', this.getVariantClassName_('blocklyFlyout'));
  }
  goog.dom.insertSiblingAfter(flyoutSvg, this.workspace_.getParentSvg());

  if (flags.enableModernToolboxDeleteOverlay) {
    if (!this.deleteOverlay_ && flyoutSvg && flyoutSvg.parentNode) {
      this.deleteOverlay_ = goog.dom.createDom('div', 'blocklyToolboxDeleteOverlay');
      this.deleteOverlay_.innerHTML =
          '<svg class="blocklyToolboxDeleteOverlayIcon" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
          '<rect class="blocklyToolboxDeleteOverlayBody" x="18" y="20" width="28" height="28" rx="4" ry="4"></rect>' +
          '<rect class="blocklyToolboxDeleteOverlayLid" x="15" y="14" width="34" height="5" rx="2.5" ry="2.5"></rect>' +
          '<rect class="blocklyToolboxDeleteOverlayHandle" x="26" y="10" width="12" height="4" rx="2" ry="2"></rect>' +
          '</svg>';
      flyoutSvg.parentNode.appendChild(this.deleteOverlay_);
    }
  } else if (this.deleteOverlay_) {
    goog.dom.removeNode(this.deleteOverlay_);
    this.deleteOverlay_ = null;
  }
  this.flyout_.init(workspace);
  if (flags.enableModernToolboxDeleteOverlay) {
    this.updateDeleteOverlayBounds_();
  }
};

/**
 * Fill the toolbox with categories and blocks.
 * @param {!Node} newTree DOM tree of blocks.
 * @private
 */
Blockly.Toolbox.prototype.populate_ = function(newTree) {
  this.categoryMenu_.populate(newTree);
  this.showAll_();
  this.setSelectedItem(this.categoryMenu_.categories_[0], false);
};

/**
 * Show all blocks for all categories in the flyout
 * @private
 */
Blockly.Toolbox.prototype.showAll_ = function() {
  var allContents = [];
  for (var i = 0; i < this.categoryMenu_.categories_.length; i++) {
    var category = this.categoryMenu_.categories_[i];

    // create a label node to go at the top of the category
    var labelString = '<xml><label text="' + goog.string.htmlEscape(category.name_) + '"' +
      ' id="' + goog.string.htmlEscape(category.id_) + '"' +
      ' category-label="true"' +
      ' showStatusButton="' + goog.string.htmlEscape(category.showStatusButton_) + '"' +
      ' web-class="categoryLabel">' +
      '</label></xml>';
    var labelXML = Blockly.Xml.textToDom(labelString);

    allContents.push(labelXML.firstChild);

    // "That's right, we're gonna cheat!" - AVGN
    allContents.push(Blockly.Xml.textToDom('<xml><sep gap="4"/></xml>').firstChild);

    allContents = allContents.concat(category.getContents());
  }
  this.flyout_.show(allContents);
};

/**
 * Get the width of the toolbox.
 * @return {number} The width of the toolbox.
 */
Blockly.Toolbox.prototype.getWidth = function() {
  return this.width;
};

/**
 * Get the active toolbox style variant.
 * @return {string} The active toolbox style variant.
 */
Blockly.Toolbox.prototype.getStyleVariant = function() {
  return this.toolboxStyleVariant_;
};

/**
 * Get the width reserved for the category rail.
 * @return {number} Width of the category rail in pixels.
 */
Blockly.Toolbox.prototype.getCategoryMenuWidth = function() {
  if (this.toolboxStyleVariant_ == Blockly.Toolbox.StyleVariant.MODERN_LIST) {
    return 100;
  }
  return 60;
};

/**
 * Build the class name for a toolbox-owned element.
 * @param {string} baseClass The base class name.
 * @return {string} Space-separated class names.
 * @private
 */
Blockly.Toolbox.prototype.getVariantClassName_ = function(baseClass) {
  if (!this.toolboxStyleVariant_) {
    return baseClass;
  }
  return baseClass + ' ' + baseClass + 'Variant-' + this.toolboxStyleVariant_;
};

/**
 * Find the closest ancestor that declares the current theme style.
 * @return {?Element} The theme host element, if any.
 * @private
 */
Blockly.Toolbox.prototype.findThemeStyleHost_ = function() {
  var node = this.workspace_.getParentSvg();
  while (node) {
    if (node.getAttribute && node.hasAttribute('data-theme-style')) {
      return /** @type {!Element} */ (node);
    }
    node = node.parentNode;
  }
  return null;
};

/**
 * Map a theme style name to a toolbox layout variant.
 * @param {string} themeStyle The active theme style.
 * @return {string} The toolbox style variant.
 * @private
 */
Blockly.Toolbox.prototype.getStyleVariantForTheme_ = function(themeStyle) {
  if (themeStyle == 'modern') {
    return Blockly.Toolbox.StyleVariant.MODERN_LIST;
  }
  return '';
};

/**
 * Start watching the host theme style so toolbox geometry updates live.
 * @private
 */
Blockly.Toolbox.prototype.initThemeStyleSync_ = function() {
  this.themeStyleHost_ = this.findThemeStyleHost_();
  if (!this.themeStyleHost_ || typeof MutationObserver != 'function') {
    return;
  }
  this.themeStyleObserver_ = new MutationObserver(this.updateThemeStyleVariant_.bind(this));
  this.themeStyleObserver_.observe(this.themeStyleHost_, {
    attributes: true,
    attributeFilter: ['data-theme-style']
  });
};

/**
 * Sync toolbox classes and geometry from the host theme style.
 * @private
 */
Blockly.Toolbox.prototype.updateThemeStyleVariant_ = function() {
  var previousVariant = this.toolboxStyleVariant_;
  var themeStyle = this.themeStyleHost_ && this.themeStyleHost_.getAttribute ?
    this.themeStyleHost_.getAttribute('data-theme-style') : '';
  var nextVariant = this.getStyleVariantForTheme_(themeStyle || '');
  if (nextVariant == previousVariant) {
    return;
  }
  this.toolboxStyleVariant_ = nextVariant;
  if (this.categoryMenu_) {
    this.categoryMenu_.table.style.transform = '';
    this.HtmlDiv.scrollTop = 0;
    this.scrollY_ = 0;
  }
  this.restoreClassicSelectionAfterVariantSwitch_(previousVariant, nextVariant);
  if (this.HtmlDiv) {
    this.position();
  }
};

/**
 * When moving from modern to classic mode, ensure a category is selected
 * and the flyout is visible.
 * @param {string} previousVariant Variant before the update.
 * @param {string} nextVariant Variant after the update.
 * @private
 */
Blockly.Toolbox.prototype.restoreClassicSelectionAfterVariantSwitch_ = function(previousVariant, nextVariant) {
  if (previousVariant != Blockly.Toolbox.StyleVariant.MODERN_LIST ||
      nextVariant == Blockly.Toolbox.StyleVariant.MODERN_LIST) {
    return;
  }
  if (!this.flyout_ || !this.categoryMenu_ || !this.categoryMenu_.categories_ ||
      this.categoryMenu_.categories_.length == 0) {
    return;
  }

  var categoryToSelect = null;
  if (this.selectedItem_ && this.selectedItem_.id_) {
    categoryToSelect = this.selectedItem_;
  }

  if (!categoryToSelect && this.lastCategory_ && this.lastCategory_.id_) {
    var lastCategoryId = this.lastCategory_.id_;
    for (var i = 0; i < this.categoryMenu_.categories_.length; i++) {
      var category = this.categoryMenu_.categories_[i];
      if (category && category.id_ == lastCategoryId) {
        categoryToSelect = category;
        break;
      }
    }
  }

  if (!categoryToSelect) {
    categoryToSelect = this.categoryMenu_.categories_[0];
  }

  if (categoryToSelect) {
    this.setSelectedItem(categoryToSelect, true);
    this.flyout_.setVisible(true);
  }
};

/**
 * Get the height of the toolbox, not including the block menu.
 * @return {number} The height of the toolbox.
 */
Blockly.Toolbox.prototype.getHeight = function() {
  return this.categoryMenu_ ? this.categoryMenu_.getHeight() : 0;
};

/**
 * Move the toolbox to the edge.
 */
Blockly.Toolbox.prototype.position = function() {
  var treeDiv = this.HtmlDiv;
  if (!treeDiv) {
    // Not initialized yet.
    return;
  }
  var svg = this.workspace_.getParentSvg();
  var svgSize = Blockly.svgSize(svg);
  if (this.horizontalLayout_) {
    treeDiv.style.left = '0';
    treeDiv.style.height = 'auto';
    treeDiv.style.width = svgSize.width + 'px';
    this.height = treeDiv.offsetHeight;
    if (this.toolboxPosition == Blockly.TOOLBOX_AT_TOP) {  // Top
      treeDiv.style.top = '0';
    } else {  // Bottom
      treeDiv.style.bottom = '0';
    }
  } else {
    if (this.toolboxPosition == Blockly.TOOLBOX_AT_RIGHT) {  // Right
      treeDiv.style.right = '0';
    } else {  // Left
      treeDiv.style.left = '0';
    }
    treeDiv.style.height = '100%';
  }
  this.width = this.flyout_.getWidth() + this.getCategoryMenuWidth();
  if (this.HtmlDiv) {
    this.HtmlDiv.className = this.getVariantClassName_('blocklyToolboxDiv');
  }
  if (this.categoryMenu_) {
    this.categoryMenu_.setStyleVariant(this.toolboxStyleVariant_);
  }
  if (this.flyout_ && this.flyout_.svgGroup_) {
    this.flyout_.svgGroup_.setAttribute('class', this.getVariantClassName_('blocklyFlyout'));
  }
  if (this.flyout_ && this.flyout_.refreshModernUiState_) {
    this.flyout_.refreshModernUiState_();
  }

  var injectionDiv = svg && svg.parentNode ? svg.parentNode : null;
  var modernDeleteOverlayEnabled = (Blockly.FeatureFlags || {}).enableModernToolboxDeleteOverlay;
  var isModernVariant = this.toolboxStyleVariant_ == Blockly.Toolbox.StyleVariant.MODERN_LIST;
  if (injectionDiv && (!modernDeleteOverlayEnabled || !isModernVariant)) {
    Blockly.utils.removeClass(injectionDiv, 'blocklyToolboxDeleteMode');
  }

  this.flyout_.position();
  if ((Blockly.FeatureFlags || {}).enableModernToolboxDeleteOverlay) {
    this.updateDeleteOverlayBounds_();
  }
  if (this.workspace_ && this.workspace_.recordCachedAreas) {
    this.workspace_.recordCachedAreas();
  }
};

/**
 * Position the modern delete overlay so it covers the toolbox rail and flyout
 * without spilling over the rest of the workspace.
 * @private
 */
Blockly.Toolbox.prototype.updateDeleteOverlayBounds_ = function() {
  if (!(Blockly.FeatureFlags || {}).enableModernToolboxDeleteOverlay) {
    return;
  }
  if (!this.deleteOverlay_ || !this.HtmlDiv || !this.flyout_ || !this.flyout_.svgGroup_) {
    return;
  }
  var host = this.workspace_ && this.workspace_.getParentSvg && this.workspace_.getParentSvg();
  host = host && host.parentNode ? host.parentNode : null;
  if (!host || !host.getBoundingClientRect) {
    return;
  }
  var hostRect = host.getBoundingClientRect();
  var toolboxRect = this.HtmlDiv.getBoundingClientRect();
  var flyoutVisible = !!(this.flyout_.isVisible && this.flyout_.isVisible());

  var left = toolboxRect.left - hostRect.left;
  var top = toolboxRect.top - hostRect.top;
  var right = toolboxRect.right - hostRect.left;
  var bottom = toolboxRect.bottom - hostRect.top;

  // When flyout is open, include flyout area. When closed, keep overlay tight
  // to the category rail so delete mode doesn't dim a large inactive region.
  if (flyoutVisible) {
    var flyoutRect = this.flyout_.svgGroup_.getBoundingClientRect();
    left = Math.min(toolboxRect.left, flyoutRect.left) - hostRect.left;
    top = Math.min(toolboxRect.top, flyoutRect.top) - hostRect.top;
    right = Math.max(toolboxRect.right, flyoutRect.right) - hostRect.left;
    bottom = Math.max(toolboxRect.bottom, flyoutRect.bottom) - hostRect.top;
  }

  this.deleteOverlay_.style.left = Math.round(left) + 'px';
  this.deleteOverlay_.style.top = Math.round(top) + 'px';
  this.deleteOverlay_.style.width = Math.max(0, Math.round(right - left)) + 'px';
  this.deleteOverlay_.style.height = Math.max(0, Math.round(bottom - top)) + 'px';
};

/**
 * Unhighlight any previously specified option.
 */
Blockly.Toolbox.prototype.clearSelection = function() {
  this.setSelectedItem(null);
};

/**
 * Adds a style on the toolbox. Usually used to change the cursor.
 * @param {string} style The name of the class to add.
 * @package
 */
Blockly.Toolbox.prototype.addStyle = function(style) {
  Blockly.utils.addClass(/** @type {!Element} */ (this.HtmlDiv), style);
};

/**
 * Removes a style from the toolbox. Usually used to change the cursor.
 * @param {string} style The name of the class to remove.
 * @package
 */
Blockly.Toolbox.prototype.removeStyle = function(style) {
  Blockly.utils.removeClass(/** @type {!Element} */ (this.HtmlDiv), style);
};

/**
 * Return the deletion rectangle for this toolbox.
 * @return {goog.math.Rect} Rectangle in which to delete.
 */
Blockly.Toolbox.prototype.getClientRect = function() {
  if (!this.HtmlDiv) {
    return null;
  }

  var flags = Blockly.FeatureFlags || {};
  var isModernVariant = this.getStyleVariant &&
      this.getStyleVariant() == Blockly.Toolbox.StyleVariant.MODERN_LIST;

  if (flags.enableModernToolboxDeleteOverlay && isModernVariant &&
      this.flyout_ && this.flyout_.svgGroup_) {
    var toolboxRect = this.HtmlDiv.getBoundingClientRect();
    var left = toolboxRect.left;
    var top = toolboxRect.top;
    var right = toolboxRect.right;
    var bottom = toolboxRect.bottom;

    // Match delete hit-testing to the overlay footprint: include flyout only
    // while the flyout is visible.
    if (this.flyout_.isVisible && this.flyout_.isVisible()) {
      var flyoutRect = this.flyout_.svgGroup_.getBoundingClientRect();
      left = Math.min(toolboxRect.left, flyoutRect.left);
      top = Math.min(toolboxRect.top, flyoutRect.top);
      right = Math.max(toolboxRect.right, flyoutRect.right);
      bottom = Math.max(toolboxRect.bottom, flyoutRect.bottom);
    }

    return new goog.math.Rect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
  }

  // If not an auto closing flyout, always use the (larger) flyout client rect
  if (!this.flyout_.autoClose) {
    return this.flyout_.getClientRect();
  }

  // BIG_NUM is offscreen padding so that blocks dragged beyond the toolbox
  // area are still deleted.  Must be smaller than Infinity, but larger than
  // the largest screen size.
  var BIG_NUM = 10000000;
  var toolboxRect = this.HtmlDiv.getBoundingClientRect();

  var x = toolboxRect.left;
  var y = toolboxRect.top;
  var width = toolboxRect.width;
  var height = toolboxRect.height;

  // Assumes that the toolbox is on the SVG edge.  If this changes
  // (e.g. toolboxes in mutators) then this code will need to be more complex.
  if (this.toolboxPosition == Blockly.TOOLBOX_AT_LEFT) {
    return new goog.math.Rect(-BIG_NUM, -BIG_NUM, BIG_NUM + x + width,
        2 * BIG_NUM);
  } else if (this.toolboxPosition == Blockly.TOOLBOX_AT_RIGHT) {
    return new goog.math.Rect(toolboxRect.right - width, -BIG_NUM, BIG_NUM + width, 2 * BIG_NUM);
  } else if (this.toolboxPosition == Blockly.TOOLBOX_AT_TOP) {
    return new goog.math.Rect(-BIG_NUM, -BIG_NUM, 2 * BIG_NUM,
        BIG_NUM + y + height);
  } else {  // Bottom
    return new goog.math.Rect(0, y, 2 * BIG_NUM, BIG_NUM);
  }
};

/**
 * Update the flyout's contents without closing it.  Should be used in response
 * to a change in one of the dynamic categories, such as variables or
 * procedures.
 */
Blockly.Toolbox.prototype.refreshSelection = function() {
  this.showAll_();
};

/**
 * @return {Blockly.Toolbox.Category} the currently selected category.
 */
Blockly.Toolbox.prototype.getSelectedItem = function() {
  return this.selectedItem_;
};

/**
 * @return {string} The name of the currently selected category.
 */
Blockly.Toolbox.prototype.getSelectedCategoryName = function() {
  return this.selectedItem_.name_;
};

/**
 * @return {string} The id of the currently selected category.
 * @public
 */
Blockly.Toolbox.prototype.getSelectedCategoryId = function() {
  return this.selectedItem_.id_;
};

/**
 * @return {number} The distance flyout is scrolled below the top of the currently
 * selected category.
 */
Blockly.Toolbox.prototype.getCategoryScrollOffset = function() {
  if (!this.selectedItem_ || !this.selectedItem_.id_ || !this.flyout_ ||
      !this.flyout_.categoryScrollPositions) {
    return null;
  }
  var categoryPos = this.getCategoryPositionById(this.getSelectedCategoryId());
  if (!goog.isNumber(categoryPos) || !isFinite(categoryPos)) {
    return null;
  }
  return this.flyout_.getScrollPos() - categoryPos;
};

/**
 * Get the position of a category by name.
 * @param  {string} name The name of the category.
 * @return {number} The position of the category.
 */
Blockly.Toolbox.prototype.getCategoryPositionByName = function(name) {
  var scrollPositions = this.flyout_.categoryScrollPositions;
  for (var i = 0; i < scrollPositions.length; i++) {
    if (name === scrollPositions[i].categoryName) {
      return scrollPositions[i].position;
    }
  }
};

/**
 * Get the position of a category by id.
 * @param  {string} id The id of the category.
 * @return {number} The position of the category.
 * @public
 */
Blockly.Toolbox.prototype.getCategoryPositionById = function(id) {
  var scrollPositions = this.flyout_.categoryScrollPositions;
  for (var i = 0; i < scrollPositions.length; i++) {
    if (id === scrollPositions[i].categoryId) {
      return scrollPositions[i].position;
    }
  }
};

/**
 * Get the length of a category by name.
 * @param  {string} name The name of the category.
 * @return {number} The length of the category.
 */
Blockly.Toolbox.prototype.getCategoryLengthByName = function(name) {
  var scrollPositions = this.flyout_.categoryScrollPositions;
  for (var i = 0; i < scrollPositions.length; i++) {
    if (name === scrollPositions[i].categoryName) {
      return scrollPositions[i].length;
    }
  }
};

/**
 * Get the length of a category by id.
 * @param  {string} id The id of the category.
 * @return {number} The length of the category.
 * @public
 */
Blockly.Toolbox.prototype.getCategoryLengthById = function(id) {
  var scrollPositions = this.flyout_.categoryScrollPositions;
  for (var i = 0; i < scrollPositions.length; i++) {
    if (id === scrollPositions[i].categoryId) {
      return scrollPositions[i].length;
    }
  }
};

/**
 * Set the scroll position of the flyout.
 * @param {number} pos The position to set.
 */
Blockly.Toolbox.prototype.setFlyoutScrollPos = function(pos) {
  this.flyout_.setScrollPos(pos);
};


/**
 * Set the currently selected category.
 * @param {Blockly.Toolbox.Category} item The category to select.
 * @param {boolean=} opt_shouldScroll Whether to scroll to the selected category. Defaults to true.
 */
Blockly.Toolbox.prototype.setSelectedItem = function(item, opt_shouldScroll) {
  if (typeof opt_shouldScroll === 'undefined') {
    opt_shouldScroll = true;
  }
  var preserveCategoryScroll = (Blockly.FeatureFlags || {}).enableCategoryScrollOffsetMemory;
  if (preserveCategoryScroll && this.selectedItem_ && this.selectedItem_.id_ && this.flyout_ && this.flyout_.categoryScrollPositions) {
    var previousCategoryId = this.selectedItem_.id_;
    var previousOffset = this.getCategoryScrollOffset();
    if (goog.isNumber(previousOffset) && isFinite(previousOffset)) {
      this.categoryScrollOffsets_[previousCategoryId] = Math.max(0, previousOffset);
    }
  }
  if (this.selectedItem_) {
    // They selected a different category but one was already open.  Close it.
    this.selectedItem_.setSelected(false);
  }
  this.selectedItem_ = item;
  if (this.selectedItem_ != null) {
    this.lastCategory_ = this.selectedItem_;
    this.selectedItem_.setSelected(true);
    // Scroll flyout to the top of the selected category
    var categoryId = item.id_;
    if (opt_shouldScroll) {
      var rememberedOffset = preserveCategoryScroll ? this.categoryScrollOffsets_[categoryId] : undefined;
      if (goog.isNumber(rememberedOffset) && isFinite(rememberedOffset)) {
        var categoryPosition = this.getCategoryPositionById(categoryId);
        var categoryLength = this.getCategoryLengthById(categoryId);
        if (!goog.isNumber(categoryLength) || !isFinite(categoryLength)) {
          categoryLength = 0;
        }
        var clampedOffset = categoryLength > 0 ? Math.min(Math.max(0, rememberedOffset), categoryLength) : Math.max(0, rememberedOffset);
        this.flyout_.setVisible(true);
        this.flyout_.scrollTo(categoryPosition + clampedOffset);
      } else {
        this.scrollToCategoryById(categoryId);
      }
    }
  }
};

/**
 * Select and scroll to a category by name.
 * @param {string} name The name of the category to select and scroll to.
 */
Blockly.Toolbox.prototype.setSelectedCategoryByName = function(name) {
  this.selectCategoryByName(name);
  this.scrollToCategoryByName(name);
};

/**
 * Select and scroll to a category by id.
 * @param {string} id The id of the category to select and scroll to.
 * @public
 */
Blockly.Toolbox.prototype.setSelectedCategoryById = function(id) {
  this.selectCategoryById(id);
  this.scrollToCategoryById(id);
};

/**
 * Scroll to a category by name.
 * @param {string} name The name of the category to scroll to.
 * @package
 */
Blockly.Toolbox.prototype.scrollToCategoryByName = function(name) {
  var scrollPositions = this.flyout_.categoryScrollPositions;
  for (var i = 0; i < scrollPositions.length; i++) {
    if (name === scrollPositions[i].categoryName) {
      this.flyout_.setVisible(true);
      this.flyout_.scrollTo(scrollPositions[i].position);
      return;
    }
  }
};

/**
 * Scroll to a category by id.
 * @param {string} id The id of the category to scroll to.
 * @public
 */
Blockly.Toolbox.prototype.scrollToCategoryById = function(id) {
  var scrollPositions = this.flyout_.categoryScrollPositions;
  for (var i = 0; i < scrollPositions.length; i++) {
    if (id === scrollPositions[i].categoryId) {
      this.flyout_.setVisible(true);
      this.flyout_.scrollTo(scrollPositions[i].position);
      return;
    }
  }
};

/**
 * Get a category by its index.
 * @param  {number} index The index of the category.
 * @return {Blockly.Toolbox.Category} the category, or null if there are no categories.
 * @package
 */
Blockly.Toolbox.prototype.getCategoryByIndex = function(index) {
  if (!this.categoryMenu_.categories_) return null;
  return this.categoryMenu_.categories_[index];
};

/**
 * Select a category by name.
 * @param {string} name The name of the category to select.
 * @package
 */
Blockly.Toolbox.prototype.selectCategoryByName = function(name) {
  for (var i = 0; i < this.categoryMenu_.categories_.length; i++) {
    var category = this.categoryMenu_.categories_[i];
    if (name === category.name_) {
      if (this.selectedItem_) {
        this.selectedItem_.setSelected(false);
      }
      this.selectedItem_ = category;
      this.selectedItem_.setSelected(true);
      return;
    }
  }
};

/**
 * Select a category by id.
 * @param {string} id The id of the category to select.
 * @package
 */
Blockly.Toolbox.prototype.selectCategoryById = function(id) {
  for (var i = 0; i < this.categoryMenu_.categories_.length; i++) {
    var category = this.categoryMenu_.categories_[i];
    if (id === category.id_) {
      if (this.selectedItem_) {
        this.selectedItem_.setSelected(false);
      }
      this.selectedItem_ = category;
      this.selectedItem_.setSelected(true);
      return;
    }
  }
};

/**
 * Wrapper function for calling setSelectedItem from a touch handler.
 * @param {Blockly.Toolbox.Category} item The category to select.
 * @return {function} A function that can be passed to bindEvent.
 */
Blockly.Toolbox.prototype.setSelectedItemFactory = function(item) {
  var selectedItem = item;
  return function() {
    if (!this.workspace_.isDragging()) {
      if (Math.abs(this.scrollY_ - this.lmbScrollY_) <= 48) {
        if (this.selectedItem_ && selectedItem && this.selectedItem_.id_ === selectedItem.id_) {
          if (this.getStyleVariant() == Blockly.Toolbox.StyleVariant.MODERN_LIST &&
              (Blockly.FeatureFlags || {}).enableModernCategoryDeselect) {
            this.setSelectedItem(null, false);
            this.flyout_.setVisible(false);
          } else {
            this.scrollToCategoryById(selectedItem.id_);
          }
        } else {
          this.setSelectedItem(selectedItem);
        }
      }
      Blockly.Touch.clearTouchIdentifier();

      this.lmb_ = false;
    }
  };
};

// Category menu
/**
 * Class for a table of category titles that will control which category is
 * displayed.
 * @param {Blockly.Toolbox} parent The toolbox that owns the category menu.
 * @param {Element} parentHtml The containing html div.
 * @constructor
 */
Blockly.Toolbox.CategoryMenu = function(parent, parentHtml) {
  this.parent_ = parent;
  this.height_ = 0;
  this.parentHtml_ = parentHtml;
  this.startReorder_ = this.onReorderStart_.bind(this);
  this.reorder_ = null;
  this.createDom();
  this.categories_ = [];
};

/**
 * should i actually comment this?
 * @param {number} oy offset y.
 * @param {function?} [cb] magical hack to allow for easier monkey patching.
 * @returns {string} final translation shtuff.
 * @public
 */
Blockly.Toolbox.CategoryMenu.prototype.getTranslate = function(oy, cb) {
  var h1 = this.getHeight();
  var h2 = this.parent_.getClientRect().height;
  if (oy <= 0 || h1 <= h2) {
    oy = 0;
  } else {
    if (oy >= h1 - 60) {
      oy = h1 - 60;
    }
  }
  this.parent_.scrollY_ = oy;
  return (cb || (function(a) { return a; }))('translateY(' + -oy + 'px)');
};

/**
 * @return {number} the height of the category menu.
 */
Blockly.Toolbox.CategoryMenu.prototype.getHeight = function() {
  return this.height_;
};

/**
 * Create the DOM for the category menu.
 */
Blockly.Toolbox.CategoryMenu.prototype.createDom = function() {
  var baseClass = this.parent_.horizontalLayout_ ?
    'scratchCategoryMenuHorizontal' : 'scratchCategoryMenu';
  this.table = goog.dom.createDom('div', this.getVariantClassName_(baseClass));
  this.table.addEventListener('mousedown', this.startReorder_);
  this.table.addEventListener('touchstart', this.startReorder_);
  this.parentHtml_.appendChild(this.table);
};

/** @private */
Blockly.Toolbox.CategoryMenu.prototype.onReorderStart_ = function(e) {
  var toolbox = this.parent_;
  var touch = e.type == 'touchstart';
  if (typeof toolbox.onCategoryReorder != 'function' || this.reorder_ ||
      (touch ? e.touches.length != 1 : e.button != 0 || Blockly.utils.isRightButton(e))) {
    return;
  }
  var source = this.categories_.find(function(category) {
    return category.id_ && category.parentHtml_.contains(e.target);
  });
  if (!source) return;

  var menu = this;
  var doc = this.table.ownerDocument;
  var start = touch ? e.changedTouches[0] : e;
  var drag = this.reorder_ = {touch: touch, active: false, swipe: false};
  var moveEvent = touch ? 'touchmove' : 'mousemove';
  var endEvent = touch ? 'touchend' : 'mouseup';
  function point(event) {
    if (!touch) return event;
    for (var i = 0; i < event.changedTouches.length; i++) {
      if (event.changedTouches[i].identifier == start.identifier) return event.changedTouches[i];
    }
    return null;
  }
  function activate() {
    if (typeof toolbox.onCategoryReorder != 'function') return;
    drag.active = true;
    drag.from = menu.categories_.indexOf(source);
    drag.start = start;
    source.parentHtml_.classList.add('scratchCategoryLifted');
    menu.table.classList.add('scratchCategorySorting');
    menu.updateReorderPreview_(start);
  }
  function abandonTouch() {
    clearTimeout(drag.timer);
    drag.swipe = true;
    drag.active = false;
    menu.clearReorderPreview_();
  }
  function move(event) {
    var p = point(event);
    if (!p || drag.swipe) return;
    if (!drag.active) {
      var dx = p.clientX - start.clientX;
      var dy = p.clientY - start.clientY;
      if (Math.hypot(dx, dy) < Blockly.FLYOUT_DRAG_RADIUS) return;
      if (touch) {
        abandonTouch();
        return;
      }
      activate();
    }
    if (drag.active) {
      event.preventDefault();
      menu.updateReorderPreview_(p);
    }
  }
  function end(event) {
    var p = point(event);
    if (!p || (!touch && event.button != 0)) return;
    var cancel = event.type == 'touchcancel';
    var index = drag.active && !cancel ? menu.updateReorderPreview_(p) : -1;
    var from = menu.categories_.indexOf(source);
    var before = menu.categories_[index];
    if (drag.active || drag.swipe || cancel) {
      // Don't let the release select a category after a drag.
      event.stopPropagation();
      event.preventDefault();
    }
    cleanup();
    if (index >= 0 && index != from && index != from + 1 &&
        (!before || before.id_) && typeof toolbox.onCategoryReorder == 'function') {
      toolbox.onCategoryReorder(source.id_, before ? before.id_ : null);
    }
  }
  function contextMenu(event) {
    if (touch && !drag.swipe) event.preventDefault();
  }
  function cleanup() {
    clearTimeout(drag.timer);
    menu.clearReorderPreview_();
    menu.reorder_ = null;
    toolbox.lmb_ = false;
    doc.removeEventListener(moveEvent, move, true);
    doc.removeEventListener(endEvent, end, true);
    doc.removeEventListener('touchstart', abandonTouch, true);
    doc.removeEventListener('touchcancel', end, true);
    menu.table.removeEventListener('contextmenu', contextMenu);
    doc.defaultView.removeEventListener('blur', cleanup);
  }
  drag.cleanup = cleanup;
  doc.addEventListener(moveEvent, move, {capture: true, passive: false});
  doc.addEventListener(endEvent, end, {capture: true, passive: false});
  doc.defaultView.addEventListener('blur', cleanup);
  if (touch) {
    drag.timer = setTimeout(activate, Blockly.LONGPRESS);
    doc.addEventListener('touchstart', abandonTouch, true);
    doc.addEventListener('touchcancel', end, true);
    this.table.addEventListener('contextmenu', contextMenu);
  }
};

/** @private */
Blockly.Toolbox.CategoryMenu.prototype.clearReorderPreview_ = function() {
  if (!this.table.classList.contains('scratchCategorySorting')) return;
  this.table.classList.remove('scratchCategorySorting');
  this.categories_.forEach(function(category) {
    category.parentHtml_.classList.remove('scratchCategoryLifted');
    category.item_.style.removeProperty('--category-drag-x');
    category.item_.style.removeProperty('--category-drag-y');
  });
};

/** Preview the insertion slot without moving the rows used for hit testing. @private */
Blockly.Toolbox.CategoryMenu.prototype.updateReorderPreview_ = function(p) {
  var drag = this.reorder_;
  var rail = this.parentHtml_.getBoundingClientRect();
  var x = p.clientX, y = p.clientY;
  var inside = x >= rail.left && x < rail.right && y >= rail.top && y < rail.bottom;
  var horizontal = this.parent_.horizontalLayout_;
  var rects = this.categories_.map(function(category) {
    return category.parentHtml_.getBoundingClientRect();
  });
  var best = Infinity, index = -1, after = false;
  for (var i = 0; inside && i < rects.length; i++) {
    var rect = rects[i];
    var dx = Math.max(rect.left - x, 0, x - rect.right);
    var dy = Math.max(rect.top - y, 0, y - rect.bottom);
    var distance = dx * dx + dy * dy;
    if (distance < best) {
      best = distance;
      index = i;
      after = horizontal ? x >= (rect.left + rect.right) / 2 : y >= (rect.top + rect.bottom) / 2;
    }
  }
  var before = index < 0 ? -1 : index + (after ? 1 : 0);
  var target = before < 0 ? drag.from : before - (before > drag.from ? 1 : 0);
  this.categories_.forEach(function(category, i) {
    var dx = 0, dy = 0;
    if (i == drag.from) {
      dx = horizontal ? x - drag.start.clientX : 0;
      dy = y - drag.start.clientY;
    } else {
      var slot = i;
      if (i >= target && i < drag.from) slot++;
      if (i <= target && i > drag.from) slot--;
      dx = rects[slot].left - rects[i].left;
      dy = rects[slot].top - rects[i].top;
    }
    category.item_.style.setProperty('--category-drag-x', dx + 'px');
    category.item_.style.setProperty('--category-drag-y', dy + 'px');
  });
  return before;
};

/**
 * Build the class name for the category menu wrapper.
 * @param {string} baseClass Base class name.
 * @return {string} Space-separated class names.
 */
Blockly.Toolbox.CategoryMenu.prototype.getVariantClassName_ = function(baseClass) {
  var variant = this.parent_.getStyleVariant();
  if (!variant) {
    return baseClass;
  }
  return baseClass + ' ' + baseClass + 'Variant-' + variant;
};

/**
 * Apply a new style variant class to the category menu wrapper.
 * @param {string} variant Toolbox style variant.
 */
Blockly.Toolbox.CategoryMenu.prototype.setStyleVariant = function(variant) {
  if (!this.table || this.parent_.horizontalLayout_) {
    return;
  }
  this.table.className = this.getVariantClassName_('scratchCategoryMenu');
  for (var i = 0, category; category = this.categories_[i]; i++) {
    category.updateTooltip_();
  }
};

/**
 * Fill the toolbox with categories and blocks by creating a new
 * {Blockly.Toolbox.Category} for every category tag in the toolbox xml.
 * @param {Node} domTree DOM tree of blocks, or null.
 */
Blockly.Toolbox.CategoryMenu.prototype.populate = function(domTree) {
  if (!domTree) {
    return;
  }

  // Remove old categories
  this.dispose();
  this.createDom();
  var categories = [];
  // Find actual categories from the DOM tree.
  for (var i = 0, child; child = domTree.childNodes[i]; i++) {
    if (!child.tagName || child.tagName.toUpperCase() != 'CATEGORY') {
      continue;
    }
    categories.push(child);
  }

  // Create a single column of categories
  for (var i = 0; i < categories.length; i++) {
    var child = categories[i];
    var row = goog.dom.createDom('div', 'scratchCategoryMenuRow');
    this.table.appendChild(row);
    if (child) {
      this.categories_.push(new Blockly.Toolbox.Category(this, row,
          child));
    }
  }
  this.height_ = this.table.offsetHeight;
};

/**
 * Dispose of this Category Menu and all of its children.
 */
Blockly.Toolbox.CategoryMenu.prototype.dispose = function() {
  if (this.reorder_) this.reorder_.cleanup();
  for (var i = 0, category; category = this.categories_[i]; i++) {
    category.dispose();
  }
  this.categories_ = [];
  if (this.table) {
    this.table.removeEventListener('mousedown', this.startReorder_);
    this.table.removeEventListener('touchstart', this.startReorder_);
    goog.dom.removeNode(this.table);
    this.table = null;
  }
};


// Category
/**
 * Class for the data model of a category in the toolbox.
 * @param {Blockly.Toolbox.CategoryMenu} parent The category menu that owns this
 *     category.
 * @param {Element} parentHtml The containing html div.
 * @param {Node} domTree DOM tree of blocks.
 * @constructor
 */
Blockly.Toolbox.Category = function(parent, parentHtml, domTree) {
  this.parent_ = parent;
  this.parentHtml_ = parentHtml;
  this.name_ = domTree.getAttribute('name');
  this.id_ = domTree.getAttribute('id');
  this.setColour(domTree);
  this.custom_ = domTree.getAttribute('custom');
  this.iconURI_ = domTree.getAttribute('iconURI');
  this.showStatusButton_ = domTree.getAttribute('showStatusButton');
  this.contents_ = [];
  if (!this.custom_) {
    this.parseContents_(domTree);
  }
  this.createDom();
};

/**
 * Dispose of this category and all of its contents.
 */
Blockly.Toolbox.Category.prototype.dispose = function() {
  if (this.item_) {
    goog.dom.removeNode(this.item_);
    this.item = null;
  }
  this.parent_ = null;
  this.parentHtml_ = null;
  this.contents_ = null;
};

/**
 * Used to determine the css classes for the menu item for this category
 * based on its current state.
 * @private
 * @param {boolean=} selected Indication whether the category is currently selected.
 * @return {string} The css class names to be applied, space-separated.
 */
Blockly.Toolbox.Category.prototype.getMenuItemClassName_ = function(selected) {
  var classNames = [
    'scratchCategoryMenuItem',
    'scratchCategoryId-' + this.id_,
  ];
  if (this.iconURI_) {
    classNames.push('scratchCategoryHasIcon');
  }
  if (selected) {
    classNames.push('categorySelected');
  }
  return classNames.join(' ');
};

/**
 * Create the DOM for a category in the toolbox.
 */
Blockly.Toolbox.Category.prototype.createDom = function() {
  var toolbox = this.parent_.parent_;
  this.item_ = goog.dom.createDom('div',
      {'class': this.getMenuItemClassName_()});
  this.updateTooltip_();
  this.item_.style.setProperty('--scratch-category-colour', this.colour_);
  if (this.iconURI_) {
    this.item_.style.setProperty('--scratch-category-icon-uri', 'url(' + this.iconURI_ + ')');
  }
  this.label_ = goog.dom.createDom('div',
      {'class': 'scratchCategoryMenuItemLabel'},
      Blockly.utils.replaceMessageReferences(this.name_));
  this.bubble_ = goog.dom.createDom('div',
      {'class': 'scratchCategoryItemBubble'});
  this.bubble_.style.backgroundColor = this.colour_;
  this.bubble_.style.borderColor = this.secondaryColour_;
  this.item_.appendChild(this.bubble_);
  if (this.iconURI_) {
    this.icon_ = goog.dom.createDom('div', {'class': 'scratchCategoryItemIcon'});
    this.item_.appendChild(this.icon_);
  }
  this.item_.appendChild(this.label_);
  this.parentHtml_.appendChild(this.item_);
  Blockly.bindEvent_(
      this.item_, 'mouseup', toolbox, toolbox.setSelectedItemFactory(this));
};

/**
 * Set the selected state of this category.
 * @param {boolean} selected Whether this category is selected.
 */
Blockly.Toolbox.Category.prototype.setSelected = function(selected) {
  this.item_.className = this.getMenuItemClassName_(selected);
};

/**
 * Keep hover tooltip enabled only for modern toolbox mode.
 * @private
 */
Blockly.Toolbox.Category.prototype.updateTooltip_ = function() {
  if (!this.item_) {
    return;
  }
  var variant = this.parent_ && this.parent_.parent_ ?
    this.parent_.parent_.getStyleVariant() : '';
  if (variant == Blockly.Toolbox.StyleVariant.MODERN_LIST) {
    this.item_.setAttribute('title', Blockly.utils.replaceMessageReferences(this.name_ || ''));
  } else {
    this.item_.removeAttribute('title');
  }
};

/**
 * Set the contents of this category from DOM.
 * @param {Node} domTree DOM tree of blocks.
 * @constructor
 */
Blockly.Toolbox.Category.prototype.parseContents_ = function(domTree) {
  for (var i = 0, child; child = domTree.childNodes[i]; i++) {
    if (!child.tagName) {
      // Skip
      continue;
    }
    switch (child.tagName.toUpperCase()) {
      case 'BLOCK':
      case 'SHADOW':
      case 'LABEL':
      case 'BUTTON':
      case 'SEP':
      case 'TEXT':
        this.contents_.push(child);
        break;
      default:
        break;
    }
  }
};

/**
 * Get the contents of this category.
 * @return {!Array|string} xmlList List of blocks to show, or a string with the
 *     name of a custom category.
 */
Blockly.Toolbox.Category.prototype.getContents = function() {
  return this.custom_ ? this.custom_ : this.contents_;
};

/**
 * Set the colour of the category's background from a DOM node.
 * @param {Node} node DOM node with "colour" and "secondaryColour" attribute.
 *     Colours are a hex string or hue on a colour wheel (0-360).
 */
Blockly.Toolbox.Category.prototype.setColour = function(node) {
  var colour = node.getAttribute('colour');
  var secondaryColour = node.getAttribute('secondaryColour');
  if (goog.isString(colour)) {
    if (colour.match(/^#[0-9a-fA-F]{6,8}$/)) {
      this.colour_ = colour;
    } else {
      this.colour_ = Blockly.hueToRgb(colour);
    }
    if (secondaryColour.match(/^#[0-9a-fA-F]{6,8}$/)) {
      this.secondaryColour_ = secondaryColour;
    } else {
      this.secondaryColour_ = Blockly.hueToRgb(secondaryColour);
    }
    this.hasColours_ = true;
  } else {
    this.colour_ = '#000000';
    this.secondaryColour_ = '#000000';
  }
};
