import assert from 'node:assert/strict';
import {contentRange} from '../../build.mjs';
const nested='<div class="content-html-source"><div class="content-html-source">x</div></div>';
assert.equal(contentRange(nested).end,nested.length);
assert.throws(()=>contentRange('<div class="content-html-source"></div><div class="content-html-source"></div>'));
console.log('Nested source accepted; sibling sources rejected');
