(function (global) {
  'use strict';

  var LETTER = /\p{L}/u;

  function isLetter(ch) {
    return LETTER.test(ch);
  }

  function countLetters(s) {
    var n = 0;
    for (var i = 0; i < s.length; i++) {
      if (isLetter(s[i])) n++;
    }
    return n;
  }

  function prefixLenForMode(mode, letterLen) {
    if (letterLen <= 3) return 0;
    if (mode === 'smart') {
      if (letterLen <= 5) return 1;
      if (letterLen <= 7) return 2;
      if (letterLen <= 10) return 3;
      return 4;
    }
    var map = { first1: 1, first2: 2, first3: 3, first4: 4 };
    var want = map[mode] || 0;
    return Math.min(want, letterLen);
  }

  function splitAfterNBoldLetters(body, boldLetterCount) {
    if (boldLetterCount <= 0) return null;
    var seen = 0;
    for (var i = 0; i < body.length; i++) {
      if (isLetter(body[i])) {
        seen++;
        if (seen === boldLetterCount) {
          return { prefix: body.slice(0, i + 1), rest: body.slice(i + 1) };
        }
      }
    }
    return null;
  }

  function isLettersAndApostropheOnly(s) {
    if (!s) return false;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c !== "'" && !isLetter(c)) return false;
    }
    return true;
  }

  function wrapWord(prefix, rest) {
    var wordSpan = document.createElement('span');
    wordSpan.className = 'aincorp-focus-word';
    wordSpan.setAttribute('data-aincorp-focus', '1');
    var pre = document.createElement('span');
    pre.className = 'aincorp-focus-prefix';
    pre.textContent = prefix;
    wordSpan.appendChild(pre);
    wordSpan.appendChild(document.createTextNode(rest));
    return wordSpan;
  }

  function appendEmphasizedSegment(segment, mode, frag) {
    if (!segment) return;
    var lc = countLetters(segment);
    if (!lc) {
      frag.appendChild(document.createTextNode(segment));
      return;
    }
    var plen = prefixLenForMode(mode, lc);
    if (plen <= 0) {
      frag.appendChild(document.createTextNode(segment));
      return;
    }
    var sp = splitAfterNBoldLetters(segment, plen);
    if (!sp) {
      frag.appendChild(document.createTextNode(segment));
      return;
    }
    frag.appendChild(wrapWord(sp.prefix, sp.rest));
  }

  function appendEmphasizedBody(body, mode, frag) {
    if (!body) return;
    if (body.indexOf('-') !== -1) {
      var parts = body.split('-');
      var hyphenNatural = parts.length > 1 && parts.every(isLettersAndApostropheOnly);
      if (hyphenNatural) {
        for (var p = 0; p < parts.length; p++) {
          if (p > 0) frag.appendChild(document.createTextNode('-'));
          appendEmphasizedSegment(parts[p], mode, frag);
        }
        return;
      }
    }
    appendEmphasizedSegment(body, mode, frag);
  }

  function transformToken(token, mode) {
    if (!token) return null;
    var i = 0;
    var lead = '';
    while (i < token.length && !isLetter(token[i])) {
      lead += token[i];
      i++;
    }
    var bodyEnd = token.length;
    while (bodyEnd > i && !isLetter(token[bodyEnd - 1])) {
      bodyEnd--;
    }
    var body = token.slice(i, bodyEnd);
    var trail = token.slice(bodyEnd);

    var frag = document.createDocumentFragment();
    if (lead) frag.appendChild(document.createTextNode(lead));
    if (body) appendEmphasizedBody(body, mode, frag);
    if (trail) frag.appendChild(document.createTextNode(trail));
    return { fragment: frag };
  }

  function transformTextNodeValue(text, mode) {
    var frag = document.createDocumentFragment();
    var re = /(\s+)/g;
    var last = 0;
    var m;
    while ((m = re.exec(text)) !== null) {
      var wordChunk = text.slice(last, m.index);
      if (wordChunk) {
        var t = transformToken(wordChunk, mode);
        if (t && t.fragment) frag.appendChild(t.fragment);
      }
      frag.appendChild(document.createTextNode(m[1]));
      last = m.index + m[1].length;
    }
    var tail = text.slice(last);
    if (tail) {
      var t2 = transformToken(tail, mode);
      if (t2 && t2.fragment) frag.appendChild(t2.fragment);
    }
    return frag;
  }

  global.AincorpFocusFormatter = {
    transformTextNodeValue: transformTextNodeValue,
  };
})(typeof self !== 'undefined' ? self : this);
