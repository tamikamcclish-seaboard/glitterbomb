/**
 * @vitest-environment jsdom
 */
import { describe, it, expect } from 'vitest';
import { sanitizeHtml } from './sanitize-html';

describe('sanitizeHtml', () => {
  // --- Allowed tags pass through ---
  it('preserves basic formatting tags: <b>, <i>, <u>, <s>, <em>, <strong>', () => {
    const input = '<b>bold</b> <i>italic</i> <u>underline</u> <s>strike</s> <em>em</em> <strong>strong</strong>';
    const result = sanitizeHtml(input);
    expect(result).toContain('<b>bold</b>');
    expect(result).toContain('<i>italic</i>');
    expect(result).toContain('<u>underline</u>');
    expect(result).toContain('<s>strike</s>');
    expect(result).toContain('<em>em</em>');
    expect(result).toContain('<strong>strong</strong>');
  });

  it('preserves heading tags: h1, h2, h3, h4', () => {
    const input = '<h1>Title</h1><h2>Subtitle</h2><h3>Section</h3><h4>Sub</h4>';
    const result = sanitizeHtml(input);
    expect(result).toContain('<h1>Title</h1>');
    expect(result).toContain('<h2>Subtitle</h2>');
    expect(result).toContain('<h3>Section</h3>');
    expect(result).toContain('<h4>Sub</h4>');
  });

  it('preserves list tags: ul, ol, li', () => {
    const input = '<ul><li>one</li><li>two</li></ul><ol><li>a</li></ol>';
    const result = sanitizeHtml(input);
    expect(result).toContain('<ul><li>one</li><li>two</li></ul>');
    expect(result).toContain('<ol><li>a</li></ol>');
  });

  it('preserves blockquote', () => {
    const input = '<blockquote>quoted text</blockquote>';
    const result = sanitizeHtml(input);
    expect(result).toContain('<blockquote>quoted text</blockquote>');
  });

  it('preserves <br> and <hr>', () => {
    const input = 'line1<br>line2<hr>';
    const result = sanitizeHtml(input);
    expect(result).toContain('<br>');
    expect(result).toContain('<hr>');
  });

  it('preserves <sub> and <sup>', () => {
    const input = 'H<sub>2</sub>O and x<sup>2</sup>';
    const result = sanitizeHtml(input);
    expect(result).toContain('<sub>2</sub>');
    expect(result).toContain('<sup>2</sup>');
  });

  // --- Links ---
  it('preserves links with valid http/https href', () => {
    const input = '<a href="https://example.com">link</a>';
    const result = sanitizeHtml(input);
    expect(result).toContain('<a href="https://example.com">link</a>');
  });

  it('strips javascript: protocol from links', () => {
    const input = '<a href="javascript:alert(1)">xss</a>';
    const result = sanitizeHtml(input);
    expect(result).not.toContain('javascript:');
    expect(result).toContain('>xss</a>');
  });

  it('strips data: protocol from links', () => {
    const input = '<a href="data:text/html,<script>alert(1)</script>">bad</a>';
    const result = sanitizeHtml(input);
    expect(result).not.toContain('data:');
  });

  it('preserves local file path in href (Windows drive letter)', () => {
    const input = '<a href="C:\\Users\\test\\doc.pdf">doc</a>';
    const result = sanitizeHtml(input);
    expect(result).toContain('href');
    expect(result).toContain('doc</a>');
  });

  it('preserves file:/// protocol in href', () => {
    const input = '<a href="file:///C:/Users/test/doc.pdf">doc</a>';
    const result = sanitizeHtml(input);
    expect(result).toContain('file:///');
  });

  it('preserves UNC path in href', () => {
    const input = '<a href="\\\\server\\share\\file.txt">file</a>';
    const result = sanitizeHtml(input);
    expect(result).toContain('href');
  });

  // --- Color/style attributes ---
  it('preserves color style on span (text color from foreColor)', () => {
    const input = '<span style="color: rgb(255, 0, 0);">red text</span>';
    const result = sanitizeHtml(input);
    expect(result).toContain('color');
    expect(result).toContain('red text');
  });

  it('preserves background-color style on span (highlight from hiliteColor)', () => {
    const input = '<span style="background-color: rgb(255, 255, 0);">highlighted</span>';
    const result = sanitizeHtml(input);
    expect(result).toContain('background-color');
    expect(result).toContain('highlighted');
  });

  it('preserves font-size style', () => {
    const input = '<span style="font-size: 18px;">large</span>';
    const result = sanitizeHtml(input);
    expect(result).toContain('font-size');
  });

  it('preserves text-align style on div', () => {
    const input = '<div style="text-align: center;">centered</div>';
    const result = sanitizeHtml(input);
    expect(result).toContain('text-align');
  });

  it('strips dangerous CSS properties (position, display, etc.)', () => {
    const input = '<span style="color: red; position: fixed; top: 0; display: none;">hidden</span>';
    const result = sanitizeHtml(input);
    expect(result).toContain('color');
    expect(result).not.toContain('position');
    expect(result).not.toContain('display');
  });

  it('preserves font tag color attribute (from execCommand foreColor)', () => {
    const input = '<font color="#ff0000">red</font>';
    const result = sanitizeHtml(input);
    expect(result).toContain('color');
    expect(result).toContain('red');
  });

  it('preserves font tag size attribute (from execCommand fontSize)', () => {
    const input = '<font size="5">large</font>';
    const result = sanitizeHtml(input);
    expect(result).toContain('size="5"');
  });

  // --- Dangerous tags stripped ---
  it('strips <script> tags but keeps text content', () => {
    const input = 'hello<script>alert("xss")</script>world';
    const result = sanitizeHtml(input);
    expect(result).not.toContain('<script');
    expect(result).toContain('hello');
    expect(result).toContain('world');
  });

  it('strips <iframe> tags', () => {
    const input = '<iframe src="https://evil.com"></iframe>text';
    const result = sanitizeHtml(input);
    expect(result).not.toContain('<iframe');
    expect(result).toContain('text');
  });

  it('allows <img> with safe src but strips event handlers', () => {
    const input = '<img src="https://example.com/img.png" onerror="alert(1)">text';
    const result = sanitizeHtml(input);
    expect(result).toContain('<img');
    expect(result).toContain('src="https://example.com/img.png"');
    expect(result).not.toContain('onerror');
  });

  it('strips img with unsafe src (non-http/file/data)', () => {
    const input = '<img src="x">text';
    const result = sanitizeHtml(input);
    expect(result).not.toContain('src="x"');
  });

  it('strips <form> and non-checkbox <input> tags', () => {
    const input = '<form action="/steal"><input type="text"></form>';
    const result = sanitizeHtml(input);
    expect(result).not.toContain('<form');
    expect(result).not.toContain('<input');
  });

  it('allows checkbox inputs', () => {
    const input = '<input type="checkbox" checked>';
    const result = sanitizeHtml(input);
    expect(result).toContain('type="checkbox"');
  });

  it('strips <style> tags', () => {
    const input = '<style>body{display:none}</style>content';
    const result = sanitizeHtml(input);
    expect(result).not.toContain('<style');
    expect(result).toContain('content');
  });

  it('strips event handler attributes on allowed tags', () => {
    const input = '<b onclick="alert(1)" onmouseover="alert(2)">text</b>';
    const result = sanitizeHtml(input);
    expect(result).not.toContain('onclick');
    expect(result).not.toContain('onmouseover');
    expect(result).toContain('<b>text</b>');
  });

  // --- Combined / round-trip ---
  it('handles complex nested formatting', () => {
    const input = '<p><b>bold <i>and italic</i></b> <span style="color: blue;">blue text</span></p>';
    const result = sanitizeHtml(input);
    expect(result).toContain('<b>');
    expect(result).toContain('<i>');
    expect(result).toContain('color');
    expect(result).toContain('blue text');
  });

  it('handles empty input', () => {
    expect(sanitizeHtml('')).toBe('');
  });

  it('handles plain text without tags', () => {
    const input = 'hello world';
    expect(sanitizeHtml(input)).toBe('hello world');
  });

  it('handles mixed safe and unsafe content', () => {
    const input = '<b>safe</b><script>bad</script><font color="red">colored</font><img src=x onerror=alert(1)>';
    const result = sanitizeHtml(input);
    expect(result).toContain('<b>safe</b>');
    expect(result).not.toContain('<script');
    expect(result).toContain('<font color="red">');
    expect(result).not.toContain('onerror');
  });
});
