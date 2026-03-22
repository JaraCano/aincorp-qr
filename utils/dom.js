(function (global) {
  'use strict';

  var SKIP_TAGS = {
    SCRIPT: 1,
    STYLE: 1,
    NOSCRIPT: 1,
    TEXTAREA: 1,
    INPUT: 1,
    SELECT: 1,
    OPTION: 1,
    BUTTON: 1,
    CODE: 1,
    PRE: 1,
    SVG: 1,
    CANVAS: 1,
    IFRAME: 1,
  };

  var MARK = 'data-aincorp-focus';
  var UI_CLASS = 'aincorp-focus-extension-ui';

  function isSkippedElement(el) {
    if (!el || el.nodeType !== 1) return true;
    var tag = el.tagName;
    if (SKIP_TAGS[tag]) return true;
    if (el.classList && el.classList.contains(UI_CLASS)) return true;
    if (el.closest && el.closest('[' + MARK + '="1"]')) return true;
    var ce = el.getAttribute && el.getAttribute('contenteditable');
    if (ce === '' || ce === 'true') return true;
    return false;
  }

  function ancestorSkipped(node) {
    var cur = node && node.parentElement;
    while (cur) {
      if (isSkippedElement(cur)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function collectTextNodes(root) {
    var out = [];
    if (!root) return out;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || !n.nodeValue.length) return NodeFilter.FILTER_REJECT;
        if (ancestorSkipped(n)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    var node;
    while ((node = walker.nextNode())) {
      out.push(node);
    }
    return out;
  }

  function restoreSubtree(root) {
    if (!root) return;
    var words = root.querySelectorAll
      ? root.querySelectorAll('.aincorp-focus-word[' + MARK + '="1"]')
      : [];
    var list = [];
    for (var i = 0; i < words.length; i++) list.push(words[i]);
    for (var j = 0; j < list.length; j++) {
      var w = list[j];
      var parent = w.parentNode;
      if (!parent) continue;
      var txt = document.createTextNode(w.textContent);
      parent.replaceChild(txt, w);
    }
  }

  function restoreDocumentBody() {
    restoreSubtree(document.body);
  }

  function applyToTextNode(textNode, mode) {
    var parent = textNode.parentNode;
    if (!parent) return;
    if (ancestorSkipped(textNode)) return;
    var F = global.AincorpFocusFormatter;
    if (!F) return;
    var frag = F.transformTextNodeValue(textNode.nodeValue, mode);
    parent.replaceChild(frag, textNode);
  }

  function processRoot(root, mode) {
    var nodes = collectTextNodes(root);
    for (var i = 0; i < nodes.length; i++) {
      applyToTextNode(nodes[i], mode);
    }
  }

  global.AincorpFocusDom = {
    SKIP_TAGS: SKIP_TAGS,
    UI_CLASS: UI_CLASS,
    isSkippedElement: isSkippedElement,
    ancestorSkipped: ancestorSkipped,
    collectTextNodes: collectTextNodes,
    restoreSubtree: restoreSubtree,
    restoreDocumentBody: restoreDocumentBody,
    applyToTextNode: applyToTextNode,
    processRoot: processRoot,
  };
})(typeof self !== 'undefined' ? self : this);
