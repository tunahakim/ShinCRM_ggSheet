/**
 * Hai luật khung dùng chung của form, chặn từ gốc để màn không tự vá từng chỗ:
 * một, căn lề của header màn (nút sát phải) và thanh nút đáy (căn giữa) là mặc định khai một lần ở CSS của chính thành phần; tệp màn và bản khai màn không được khai căn lề;
 * hai, mọi ô chọn (`Combo` gõ để lọc, `Choice` chỉ bấm) dùng chung một khung ô và một mũi tên ▾; không có luật mũi tên hay khung riêng cho từng loại.
 */

const { docTep: readFile } = require('../lib/load-gas');
const { section, check } = require('../lib/assert');

/** Ruột CSS của một tệp style, đã bỏ chú thích. */
const readCss = (path) => readFile(path).replace(/\/\*[\s\S]*?\*\//g, ' ');

/** Các luật (bộ chọn, thân) của một đoạn CSS phẳng. */
function parseRules(cssText) {
  const rules = [];
  const matcher = /([^{}]+)\{([^{}]*)\}/g;
  let match;
  while ((match = matcher.exec(cssText)) !== null) { rules.push({ selector: match[1].trim().replace(/\s+/g, ' '), body: match[2].trim() }); }
  return rules;
}

const SCREEN_FILES = ['client/screen/formScreen.html', 'client/screen/viewScreen.html', 'client/screen/viewSyncInfo.html', 'client/schema/screens/customerForm.html', 'client/schema/screens/activityForm.html', 'client/schema/screens/noteForm.html', 'client/schema/screens/formHeader.html', 'client/schema/screens/view.html'];
const ALIGN_TOKENS = /alignX|alignY|shin-l-x-|justify|text-align|margin-left|margin-right|margin:\s*0\s+auto|shin-footer-bar|shin-header-group/;

function chay(so) {
  section('sharedShell — căn lề header và thanh đáy là mặc định của thành phần');
  const frameRules = parseRules(readCss('client/style/frame.html'));
  const bodyOf = (selector) => (frameRules.filter((rule) => rule.selector === selector)[0] || { body: '' }).body;
  check(so, 'nhóm đầu của header giãn ra nên nhóm cuối sát phải, thanh nút đáy căn giữa: khai một lần ở CSS khung',
    [/flex:\s*1 1 auto/.test(bodyOf('.shin-header-group-start')) && /flex:\s*0 0 auto/.test(bodyOf('.shin-header-group-end')), /justify-content:\s*center/.test(bodyOf('.shin-footer-bar'))], [true, true]);
  check(so, 'tệp màn và bản khai màn không khai căn lề hay gọi thẳng lớp header/đáy',
    SCREEN_FILES.filter((file) => ALIGN_TOKENS.test(readFile(file).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/.*$/gm, ''))), []);

  section('sharedShell — một khung ô cho mọi ô chọn');
  const componentRules = parseRules(readCss('client/style/components.html'));
  const selectors = componentRules.map((rule) => rule.selector).join(' | ');
  const sharedFrame = componentRules.filter((rule) => /(^|, )\.shin-input(,|$)/.test(rule.selector) && /\.shin-choice-trigger/.test(rule.selector) && /border:/.test(rule.body));
  check(so, 'viền, nền, chữ của ô nhập và nút Choice khai chung một luật', sharedFrame.length, 1);
  const caretRules = componentRules.filter((rule) => /content:\s*'▾'/.test(rule.body));
  check(so, 'đúng một luật vẽ mũi tên ▾, phục vụ cả Combo và Choice',
    [caretRules.length, caretRules[0] && /\.shin-combo::after/.test(caretRules[0].selector), caretRules[0] && /\.shin-choice::after/.test(caretRules[0].selector)], [1, true, true]);
  check(so, 'không còn lớp mũi tên riêng (`shin-choice-caret`, `shin-combo-standalone::after`) trong CSS và bộ vẽ',
    [/shin-choice-caret|shin-combo-standalone::after/.test(selectors), /shin-choice-caret/.test(readFile('client/ui/renderEngine.html'))], [false, false]);
}

module.exports = { chay };
